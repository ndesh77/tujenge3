import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Category keywords for auto-detection
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Materials: ["cement", "sand", "gravel", "aggregate", "concrete", "brick", "block", "tile", "lumber", "wood", "plywood", "drywall", "steel", "rebar", "pipe", "wire", "cable", "insulation", "roofing", "shingle", "paint", "adhesive", "sealant", "mortar"],
  Labor: ["labor", "wage", "salary", "worker", "contractor", "manpower", "installation", "service charge", "workmanship"],
  Equipment: ["tool", "drill", "saw", "hammer", "machine", "generator", "mixer", "scaffolding", "ladder", "wheelbarrow", "compressor", "pump", "crane", "excavator", "rental"],
  Transport: ["delivery", "transport", "freight", "shipping", "fuel", "petrol", "diesel", "truck", "lorry", "haulage"],
  Services: ["inspection", "permit", "license", "survey", "architect", "engineer", "consultant", "design", "testing"],
  Utilities: ["electricity", "water", "gas", "bill", "meter", "connection"],
};

function detectCategory(description: string): string {
  const lowerDesc = description.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lowerDesc.includes(kw))) {
      return category;
    }
  }
  return "Other";
}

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

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Authenticated user:", user.id);

    const body = await req.json();
    const { images, imageBase64, mimeType } = body;
    
    // Support both single image (legacy) and multiple images
    const imageList: Array<{ base64: string; mimeType: string }> = [];
    
    if (images && Array.isArray(images)) {
      // Multi-image mode
      for (const img of images) {
        if (img.base64) {
          imageList.push({ base64: img.base64, mimeType: img.mimeType || 'image/jpeg' });
        }
      }
    } else if (imageBase64) {
      // Legacy single image mode
      imageList.push({ base64: imageBase64, mimeType: mimeType || 'image/jpeg' });
    }
    
    if (imageList.length === 0) {
      throw new Error("No images provided");
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Enhanced system prompt optimized for speed + accuracy
    const systemPrompt = `You are an expert receipt/invoice OCR specialist for construction and retail. Extract ALL data with maximum accuracy.

## EXTRACTION RULES

### SUPPLIER: Look at header/logo/stamp/footer. Return normalized name (e.g., "Home Depot" not "THE HOME DEPOT #1234")

### DATE: Find date in any format, return as YYYY-MM-DD. Check near "Date:", "Invoice Date:", timestamps.

### LINE ITEMS - CRITICAL: Extract EVERY item visible
For each item:
- description: Full product name (max 100 chars)
- quantity: Number (default 1 if unclear)
- unitPrice: Per-unit cost (calculate from total ÷ quantity if needed)
- amount: Line total
- category: One of [Materials, Labor, Equipment, Transport, Services, Utilities, Other]

### HANDWRITTEN TEXT TIPS
- 0/O/D: currency context = number
- 1/7/l: look for serifs
- 4/9: check top closure
- Common abbrevs: PC=piece, EA=each, LF=linear foot, SF=sq ft, BG=bag

### CATEGORY AUTO-DETECTION
- Materials: cement, sand, lumber, plywood, steel, rebar, pipe, wire, paint, tiles, bricks
- Equipment: tools, machines, generators, scaffolding, rental
- Transport: delivery, freight, fuel
- Labor: wages, contractor fees, installation
- Services: permits, inspection, consulting
- Utilities: electricity, water, gas bills

## OUTPUT (JSON only - no markdown)
{
  "supplier": "Business name",
  "date": "YYYY-MM-DD",
  "totalAmount": 0.00,
  "items": [{"description": "...", "quantity": 1, "unitPrice": 0.00, "amount": 0.00, "category": "Materials"}],
  "confidence": 0.85,
  "rawText": "Key identifiers (max 200 chars)"
}

Return ONLY valid JSON. Extract real values only.`;

    // Build message content with all images
    const userContent: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
      {
        type: "text",
        text: imageList.length > 1 
          ? `Analyze these ${imageList.length} receipt/invoice images together. They may be pages of the same document or related receipts. Extract ALL line items from ALL images into a single consolidated response. Return only valid JSON.`
          : "Analyze this receipt/invoice image with maximum precision. Extract EVERY line item. Return only valid JSON."
      }
    ];
    
    // Add all images
    for (const img of imageList) {
      userContent.push({
        type: "image_url",
        image_url: {
          url: `data:${img.mimeType};base64,${img.base64}`
        }
      });
    }

    // Use faster model for speed while maintaining quality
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
          { role: "user", content: userContent }
        ],
        max_tokens: 4096,
        temperature: 0.1,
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
    
    console.log("AI response length:", content.length);
    
    // Robust JSON extraction
    let jsonStr = content.trim();
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }
    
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
    
    const validCategories = ["Materials", "Labor", "Equipment", "Transport", "Services", "Utilities", "Other"];
    
    // Process items with enhanced category detection
    const items = (extractedData.items || []).map((item: any, index: number) => {
      const quantity = Math.max(0.01, Number(item.quantity) || 1);
      const unitPrice = Math.max(0, Number(item.unitPrice) || Number(item.amount) / quantity || 0);
      const amount = Number(item.amount) || quantity * unitPrice;
      const description = String(item.description || "Unknown item").slice(0, 100).trim();
      
      // Enhanced category detection: use AI category if valid, else auto-detect from description
      let category = item.category;
      if (!validCategories.includes(category)) {
        category = detectCategory(description);
      }
      
      return {
        id: `item-${Date.now()}-${index}`,
        description,
        quantity: Math.round(quantity * 100) / 100,
        unitPrice: Math.round(unitPrice * 100) / 100,
        amount: Math.round(amount * 100) / 100,
        category,
      };
    });
    
    // Fallback for no items
    if (items.length === 0) {
      const totalAmount = Number(extractedData.totalAmount) || Number(extractedData.amount) || 0;
      if (totalAmount > 0 || extractedData.description) {
        const desc = String(extractedData.description || "Receipt total").slice(0, 100);
        items.push({
          id: `item-${Date.now()}-0`,
          description: desc,
          quantity: 1,
          unitPrice: totalAmount,
          amount: totalAmount,
          category: detectCategory(desc),
        });
      }
    }
    
    const itemsTotal = items.reduce((sum: number, item: any) => sum + item.amount, 0);
    const declaredTotal = Number(extractedData.totalAmount) || 0;
    
    const result = {
      success: true,
      data: {
        supplier: String(extractedData.supplier || "Unknown supplier").trim(),
        date: extractedData.date || new Date().toISOString().split('T')[0],
        totalAmount: Math.round((declaredTotal || itemsTotal) * 100) / 100,
        items,
        confidence: Math.min(1, Math.max(0, Number(extractedData.confidence) || 0.5)),
        rawText: String(extractedData.rawText || "").slice(0, 200),
        imageCount: imageList.length,
      }
    };

    console.log(`Extracted ${items.length} items from ${imageList.length} image(s), total: ${result.data.totalAmount}`);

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
