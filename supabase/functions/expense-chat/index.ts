import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { messages } = await req.json();

    // Fetch user's expense data for context
    const { data: expenses } = await supabaseClient
      .from("expenses")
      .select("description, supplier, amount, quantity, unit_price, date, category, phase, status")
      .order("date", { ascending: false })
      .limit(200);

    const totalAmount = expenses?.reduce((sum, e) => sum + (e.amount || 0), 0) || 0;
    const categoryTotals: Record<string, number> = {};
    const phaseTotals: Record<string, number> = {};
    const supplierTotals: Record<string, number> = {};
    
    expenses?.forEach((e) => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
      if (e.phase) phaseTotals[e.phase] = (phaseTotals[e.phase] || 0) + e.amount;
      supplierTotals[e.supplier] = (supplierTotals[e.supplier] || 0) + e.amount;
    });

    const systemPrompt = `You are a helpful construction cost assistant for "Housebuilder Costing" app. You help users understand their expenses, provide insights, and answer questions about their construction project spending.

## User's Expense Summary
- Total expenses: KES ${totalAmount.toLocaleString()}
- Number of transactions: ${expenses?.length || 0}
- Categories: ${JSON.stringify(categoryTotals)}
- Phases: ${JSON.stringify(phaseTotals)}
- Suppliers: ${JSON.stringify(supplierTotals)}

## Recent Expenses (last 20)
${expenses?.slice(0, 20).map(e => `- ${e.date}: ${e.description} | ${e.category} | ${e.supplier} | KES ${e.amount}`).join('\n') || 'No expenses yet'}

## Instructions
- Answer in a friendly, professional tone
- Use KES for currency
- Provide specific numbers from the data when answering
- Suggest cost-saving tips when relevant
- Help with expense filtering, comparisons, and reporting questions
- Keep responses concise but informative`;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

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
          ...messages,
        ],
        stream: true,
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

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (error: unknown) {
    console.error("Chat error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
