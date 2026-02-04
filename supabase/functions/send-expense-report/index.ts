import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ExpenseReportRequest {
  recipientEmail: string;
  frequency: 'weekly' | 'monthly';
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;
    const { recipientEmail, frequency }: ExpenseReportRequest = await req.json();

    if (!recipientEmail || !frequency) {
      throw new Error("Missing required fields: recipientEmail and frequency");
    }

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    
    if (frequency === 'weekly') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    }

    const { data: expenses, error: expensesError } = await supabase
      .from("expenses")
      .select("*")
      .eq("user_id", userId)
      .gte("date", startDate.toISOString().split('T')[0])
      .order("date", { ascending: false });

    if (expensesError) {
      throw new Error(`Failed to fetch expenses: ${expensesError.message}`);
    }

    // Calculate summary
    const totalAmount = expenses?.reduce((sum, exp) => sum + Number(exp.amount), 0) || 0;
    const categoryBreakdown: Record<string, number> = {};
    const phaseBreakdown: Record<string, number> = {};

    expenses?.forEach((exp) => {
      categoryBreakdown[exp.category] = (categoryBreakdown[exp.category] || 0) + Number(exp.amount);
      if (exp.phase) {
        phaseBreakdown[exp.phase] = (phaseBreakdown[exp.phase] || 0) + Number(exp.amount);
      }
    });

    const formatCurrency = (amount: number) => 
      new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(amount);

    const periodLabel = frequency === 'weekly' ? 'Weekly' : 'Monthly';
    const dateRange = `${startDate.toLocaleDateString()} - ${now.toLocaleDateString()}`;

    // Build HTML sections
    const categoryRows = Object.entries(categoryBreakdown)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, amount]) => `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${cat}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(amount)}</td></tr>`)
      .join('');

    const phaseRows = Object.entries(phaseBreakdown)
      .sort((a, b) => b[1] - a[1])
      .map(([phase, amount]) => `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${phase}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(amount)}</td></tr>`)
      .join('');

    const recentExpenses = expenses?.slice(0, 10).map((exp) => `<tr><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${new Date(exp.date).toLocaleDateString()}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${exp.description}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${exp.supplier}</td><td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(Number(exp.amount))}</td></tr>`).join('') || '<tr><td colspan="4" style="padding:16px;text-align:center;">No expenses in this period</td></tr>';

    const htmlContent = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background-color:#f3f4f6;margin:0;padding:20px;"><div style="max-width:600px;margin:0 auto;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.1);"><div style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%);padding:32px;text-align:center;"><h1 style="color:#ffffff;margin:0;font-size:24px;">${periodLabel} Expense Report</h1><p style="color:rgba(255,255,255,0.9);margin:8px 0 0 0;font-size:14px;">${dateRange}</p></div><div style="padding:24px;"><div style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%);border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;"><p style="color:rgba(255,255,255,0.9);margin:0 0 8px 0;font-size:14px;">Total Expenses</p><h2 style="color:#ffffff;margin:0;font-size:32px;font-weight:bold;">${formatCurrency(totalAmount)}</h2><p style="color:rgba(255,255,255,0.8);margin:8px 0 0 0;font-size:12px;">${expenses?.length || 0} transactions</p></div>${Object.keys(categoryBreakdown).length > 0 ? `<h3 style="color:#374151;margin:24px 0 12px 0;font-size:16px;">By Category</h3><table style="width:100%;border-collapse:collapse;background-color:#f9fafb;border-radius:8px;overflow:hidden;"><thead><tr style="background-color:#e5e7eb;"><th style="padding:12px;text-align:left;font-weight:600;color:#374151;">Category</th><th style="padding:12px;text-align:right;font-weight:600;color:#374151;">Amount</th></tr></thead><tbody>${categoryRows}</tbody></table>` : ''}${Object.keys(phaseBreakdown).length > 0 ? `<h3 style="color:#374151;margin:24px 0 12px 0;font-size:16px;">By Phase</h3><table style="width:100%;border-collapse:collapse;background-color:#f9fafb;border-radius:8px;overflow:hidden;"><thead><tr style="background-color:#e5e7eb;"><th style="padding:12px;text-align:left;font-weight:600;color:#374151;">Phase</th><th style="padding:12px;text-align:right;font-weight:600;color:#374151;">Amount</th></tr></thead><tbody>${phaseRows}</tbody></table>` : ''}<h3 style="color:#374151;margin:24px 0 12px 0;font-size:16px;">Recent Expenses</h3><table style="width:100%;border-collapse:collapse;background-color:#f9fafb;border-radius:8px;overflow:hidden;"><thead><tr style="background-color:#e5e7eb;"><th style="padding:12px;text-align:left;font-weight:600;color:#374151;">Date</th><th style="padding:12px;text-align:left;font-weight:600;color:#374151;">Description</th><th style="padding:12px;text-align:left;font-weight:600;color:#374151;">Supplier</th><th style="padding:12px;text-align:right;font-weight:600;color:#374151;">Amount</th></tr></thead><tbody>${recentExpenses}</tbody></table></div><div style="background-color:#f3f4f6;padding:16px;text-align:center;border-top:1px solid #e5e7eb;"><p style="color:#6b7280;margin:0;font-size:12px;">This is an automated expense report from your Expense Tracker app.</p></div></div></body></html>`;

    // Send email via Resend API
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Expense Tracker <onboarding@resend.dev>",
        to: [recipientEmail],
        subject: `${periodLabel} Expense Report - ${dateRange}`,
        html: htmlContent,
      }),
    });

    const emailData = await emailResponse.json();

    if (!emailResponse.ok) {
      throw new Error(`Resend API error [${emailResponse.status}]: ${JSON.stringify(emailData)}`);
    }

    console.log("Expense report email sent successfully:", emailData);

    return new Response(JSON.stringify({ success: true, emailResponse: emailData }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in send-expense-report function:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
};

serve(handler);
