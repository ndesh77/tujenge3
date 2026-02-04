import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: authError } = await supabaseClient.auth.getClaims(token);
    
    if (authError || !claimsData?.claims) {
      console.error("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;
    console.log("Authenticated user:", userId);

    const { imageBase64, mimeType } = await req.json();
    
    if (!imageBase64) {
      throw new Error("No image provided");
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

const systemPrompt = `You are an expert receipt/invoice OCR system specialized in construction and building materials. Extract ALL line items with extremely high accuracy, including handwritten receipts.

CRITICAL EXTRACTION RULES:

1. SUPPLIER: Look at the TOP of the receipt for company name, logo text, letterhead, or store name. For handwritten receipts, look for any business name or stamp.

2. DATE: Find "Date", "Invoice Date", "Purchase Date" - convert to YYYY-MM-DD format. For handwritten dates, interpret various formats (DD/MM/YY, MM-DD-YYYY, written months). Use today's date if not found.

3. LINE ITEMS - THIS IS CRITICAL:
   - Extract EVERY individual item/product listed on the receipt
   - For handwritten receipts, carefully decipher each line even if partially unclear
   - Each item should have: description, quantity, unit price, and total amount
   - Look for itemized lists, product codes, SKUs, or individual line entries
   - If quantities aren't shown, use 1
   - Calculate unit price from total if not explicit (total / quantity)
   - For unclear handwriting, make best interpretation and note lower confidence

4. HANDWRITTEN TEXT HANDLING:
   - Carefully interpret handwritten numbers and text
   - Common confusions: 1/7, 4/9, 5/6, 0/O - use context to determine
   - Look for currency symbols or patterns to identify amounts
   - Interpret abbreviated words based on construction context

5. CATEGORIES: For EACH item, assign the BEST category from:
   Materials, Labor, Equipment, Transport, Services, Utilities, Other

6. TOTAL: Sum of all items should match receipt total (use as verification)

RESPONSE FORMAT - Return a JSON object:
{
  "supplier": "Company/store name from receipt header",
  "date": "YYYY-MM-DD format",
  "totalAmount": Total receipt amount as number,
  "items": [
    {
      "description": "Item 1 description (max 100 chars)",
      "quantity": 1,
      "unitPrice": 100.00,
      "amount": 100.00,
      "category": "Materials"
    }
  ],
  "confidence": 0.85,
  "rawText": "Key text: invoice #, location, etc (max 200 chars)"
}

CRITICAL RULES:
- Extract ACTUAL values from the image - never invent amounts
- For handwritten receipts, set lower confidence (0.4-0.7) if text is unclear
- If only a single item/total is visible, return one item with that amount
- If items are unclear but total is visible, create one item with total amount
- Always return valid JSON only, no markdown or explanation`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Extract expense information from this receipt/invoice. This may be a scanned image, photo, PDF, or handwritten document. Carefully analyze ALL text including any handwritten portions. Return only valid JSON with all line items found."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}`
                }
              }
            ]
          }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || "";
    
    // Extract JSON from response (handle markdown code blocks)
    let jsonStr = content;
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }
    
    const extractedData = JSON.parse(jsonStr.trim());
    
    // Valid categories
    const validCategories = ["Materials", "Labor", "Equipment", "Transport", "Services", "Utilities", "Other"];
    
    // Process items array
    const items = (extractedData.items || []).map((item: any, index: number) => ({
      id: `item-${Date.now()}-${index}`,
      description: String(item.description || "Unknown item").slice(0, 100),
      quantity: Number(item.quantity) || 1,
      unitPrice: Number(item.unitPrice) || Number(item.amount) || 0,
      amount: Number(item.amount) || (Number(item.quantity) || 1) * (Number(item.unitPrice) || 0),
      category: validCategories.includes(item.category) ? item.category : "Other",
    }));
    
    // If no items extracted but we have legacy format, convert it
    if (items.length === 0 && (extractedData.description || extractedData.amount)) {
      items.push({
        id: `item-${Date.now()}-0`,
        description: String(extractedData.description || "Unknown item").slice(0, 100),
        quantity: Number(extractedData.quantity) || 1,
        unitPrice: Number(extractedData.unitPrice) || Number(extractedData.amount) || 0,
        amount: Number(extractedData.amount) || 0,
        category: validCategories.includes(extractedData.category) ? extractedData.category : "Other",
      });
    }
    
    // Validate and normalize the response
    const result = {
      success: true,
      data: {
        supplier: String(extractedData.supplier || "Unknown supplier"),
        date: extractedData.date || new Date().toISOString().split('T')[0],
        totalAmount: Number(extractedData.totalAmount) || items.reduce((sum: number, item: any) => sum + item.amount, 0),
        items,
        confidence: Math.min(1, Math.max(0, Number(extractedData.confidence) || 0.5)),
        rawText: String(extractedData.rawText || "").slice(0, 200),
      }
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    console.error("Scan receipt error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
