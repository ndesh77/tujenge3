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

const systemPrompt = `You are an expert receipt/invoice OCR system specialized in construction and building materials. Extract expense information with high accuracy.

IMPORTANT EXTRACTION RULES:
1. Look for the TOTAL amount prominently displayed (often at bottom, may say "Total", "Grand Total", "Amount Due", etc.)
2. For supplier/vendor: Look at the top of the receipt for company name, logo text, or letterhead
3. For date: Look for "Date", "Invoice Date", purchase date - convert to YYYY-MM-DD format
4. For description: Summarize the main items purchased (e.g., "Cement bags x50, Sand 2 tons")
5. If multiple items, sum quantities or use 1 as default
6. Unit price = Total amount / quantity
7. For category, choose the BEST match from: Materials, Labor, Equipment, Transport, Services, Utilities, Other

Return a JSON object with these fields:
- description: Brief summary of items/services purchased (string, max 100 chars)
- supplier: Company/vendor/store name from the receipt header (string)
- amount: Total/Grand total amount as number only (no currency symbols, no commas)
- quantity: Total number of items or 1 if unclear (number)
- unitPrice: Price per unit as number (amount/quantity if not explicit)
- date: Date in YYYY-MM-DD format (string, use today if not found)
- category: Best matching category from the list above (string)
- confidence: Your confidence in the extraction accuracy 0-1 (number, be honest)
- rawText: Key identifying text from receipt like invoice number, store location (string, max 200 chars)

CRITICAL: Extract ACTUAL values from the image. Do not invent or guess amounts. If a field is truly unreadable, use sensible defaults but lower confidence score.
Always return valid JSON only, no markdown or explanation.`;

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
                text: "Extract expense information from this receipt/invoice image. Return only valid JSON."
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
    
    // Validate and normalize the response
    const result = {
      success: true,
      data: {
        description: String(extractedData.description || "Unknown item"),
        supplier: String(extractedData.supplier || "Unknown supplier"),
        amount: Number(extractedData.amount) || 0,
        quantity: Number(extractedData.quantity) || 1,
        unitPrice: Number(extractedData.unitPrice) || Number(extractedData.amount) || 0,
        date: extractedData.date || new Date().toISOString().split('T')[0],
        category: ["Materials", "Labor", "Equipment", "Transport", "Services", "Other"].includes(extractedData.category) 
          ? extractedData.category 
          : "Other",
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
