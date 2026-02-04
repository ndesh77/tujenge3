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
    // Verify authentication using getUser (more reliable than getClaims)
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

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Authenticated user:", user.id);

    const { imageBase64, mimeType } = await req.json();
    
    if (!imageBase64) {
      throw new Error("No image provided");
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Enhanced system prompt for maximum extraction accuracy
    const systemPrompt = `You are an elite receipt/invoice OCR specialist with expertise in construction, building materials, and retail receipts. Your mission is to achieve 99%+ accuracy extracting ALL data including handwritten text.

## CRITICAL EXTRACTION PROTOCOL

### 1. SUPPLIER IDENTIFICATION (Priority: High)
- **Primary sources**: Header, logo text, letterhead, footer, stamp
- **For handwritten**: Look for business name, rubber stamps, or written company names
- **Fallback**: Store address, phone number, or any business identifier
- Output: Full business name, normalized (e.g., "Home Depot" not "THE HOME DEPOT #1234")

### 2. DATE EXTRACTION (Priority: Critical)
- **Formats to recognize**: MM/DD/YYYY, DD/MM/YYYY, YYYY-MM-DD, written months (Jan, January), DD-Mon-YY
- **For handwritten**: Interpret carefully - 1 vs 7, 4 vs 9, slashes vs dashes
- **Locations**: Header, footer, timestamp areas, near "Date:", "Invoice Date:", "Transaction Date:"
- Output: YYYY-MM-DD format always

### 3. LINE ITEM EXTRACTION (Priority: Critical - EXTRACT EVERY ITEM)
For EACH line item capture:
- **Description**: Full product name, SKU/item code if shown
- **Quantity**: Default to 1 if not shown, look for "x", "qty", "@"
- **Unit Price**: May need calculation: total ÷ quantity
- **Total Amount**: Line total for that item
- **Category**: Materials | Labor | Equipment | Transport | Services | Utilities | Other

**Construction-specific recognition**:
- Lumber: 2x4, 4x4, plywood, OSB, MDF, dimensional lumber
- Fasteners: screws, nails, bolts, anchors, brackets
- Concrete: bags, rebar, mesh, forms, mix
- Electrical: wire, boxes, switches, outlets, breakers
- Plumbing: pipes, fittings, valves, fixtures
- Hardware: hinges, handles, locks, paint, adhesive

### 4. HANDWRITTEN TEXT MASTERY
**Number disambiguation**:
- 0 vs O vs D: Use context (currency = number, description = letter)
- 1 vs 7 vs l: Look for serifs, crossbars, context
- 4 vs 9: Check closure of the top
- 5 vs S vs 6: Check for curves and closures
- 2 vs Z: Check for curves

**Amount patterns**:
- Look for $ or currency symbols
- Decimal alignment suggests amounts
- Column totals help verify individual items
- Underlined numbers often = subtotals/totals

**Word interpretation**:
- Use construction vocabulary context
- Common abbreviations: PC (piece), EA (each), LF (linear foot), SF (sq ft), BG (bag)
- Partially legible words: match against common building materials

### 5. VERIFICATION
- Sum of line items should ≈ receipt total (within 5%)
- If mismatch, re-examine for missed items or misread amounts
- Tax lines should be extracted but categorized as "Other"

## OUTPUT FORMAT (JSON only, no markdown)
{
  "supplier": "Business name",
  "date": "YYYY-MM-DD",
  "totalAmount": 0.00,
  "items": [
    {
      "description": "Full item description (max 100 chars)",
      "quantity": 1,
      "unitPrice": 0.00,
      "amount": 0.00,
      "category": "Materials"
    }
  ],
  "confidence": 0.85,
  "rawText": "Key identifiers: invoice#, address snippets (max 200 chars)"
}

## RULES
1. Extract REAL values only - never fabricate data
2. For unclear handwriting: set confidence 0.4-0.7, make best interpretation
3. If only total visible without items: create single item with full amount
4. Interpret abbreviations using construction context
5. Include tax/fees as separate items if listed
6. Return ONLY valid JSON - no explanations, no markdown blocks`;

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
                text: "Analyze this receipt/invoice image with maximum precision. Extract EVERY line item, including handwritten entries. This document may be: printed receipt, handwritten invoice, PDF scan, or photo. Apply OCR with construction industry expertise. Return only valid JSON."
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
        max_tokens: 4096,
        temperature: 0.1, // Low temperature for more deterministic extraction
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI processing error: ${response.status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || "";
    
    console.log("AI raw response length:", content.length);
    
    // Robust JSON extraction
    let jsonStr = content.trim();
    
    // Remove markdown code blocks if present
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }
    
    // Remove any leading/trailing non-JSON characters
    const jsonStart = jsonStr.indexOf('{');
    const jsonEnd = jsonStr.lastIndexOf('}');
    if (jsonStart !== -1 && jsonEnd !== -1) {
      jsonStr = jsonStr.substring(jsonStart, jsonEnd + 1);
    }
    
    let extractedData;
    try {
      extractedData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("JSON parse error:", parseError, "Raw:", jsonStr.substring(0, 500));
      throw new Error("Failed to parse AI response. Please try again.");
    }
    
    // Valid categories
    const validCategories = ["Materials", "Labor", "Equipment", "Transport", "Services", "Utilities", "Other"];
    
    // Process items array with thorough validation
    const items = (extractedData.items || []).map((item: any, index: number) => {
      const quantity = Math.max(0.01, Number(item.quantity) || 1);
      const unitPrice = Math.max(0, Number(item.unitPrice) || Number(item.amount) / quantity || 0);
      const amount = Number(item.amount) || quantity * unitPrice;
      
      return {
        id: `item-${Date.now()}-${index}`,
        description: String(item.description || "Unknown item").slice(0, 100).trim(),
        quantity: Math.round(quantity * 100) / 100,
        unitPrice: Math.round(unitPrice * 100) / 100,
        amount: Math.round(amount * 100) / 100,
        category: validCategories.includes(item.category) ? item.category : "Other",
      };
    });
    
    // If no items extracted but we have legacy format or total, convert it
    if (items.length === 0) {
      const totalAmount = Number(extractedData.totalAmount) || Number(extractedData.amount) || 0;
      if (totalAmount > 0 || extractedData.description) {
        items.push({
          id: `item-${Date.now()}-0`,
          description: String(extractedData.description || "Receipt total").slice(0, 100),
          quantity: 1,
          unitPrice: totalAmount,
          amount: totalAmount,
          category: validCategories.includes(extractedData.category) ? extractedData.category : "Other",
        });
      }
    }
    
    // Calculate total from items if not provided
    const itemsTotal = items.reduce((sum: number, item: any) => sum + item.amount, 0);
    const declaredTotal = Number(extractedData.totalAmount) || 0;
    
    // Validate and normalize the response
    const result = {
      success: true,
      data: {
        supplier: String(extractedData.supplier || "Unknown supplier").trim(),
        date: extractedData.date || new Date().toISOString().split('T')[0],
        totalAmount: Math.round((declaredTotal || itemsTotal) * 100) / 100,
        items,
        confidence: Math.min(1, Math.max(0, Number(extractedData.confidence) || 0.5)),
        rawText: String(extractedData.rawText || "").slice(0, 200),
      }
    };

    console.log(`Extracted ${items.length} items, total: ${result.data.totalAmount}, confidence: ${result.data.confidence}`);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    console.error("Scan receipt error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    return new Response(JSON.stringify({ 
      success: false, 
      error: errorMessage,
      data: null 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
