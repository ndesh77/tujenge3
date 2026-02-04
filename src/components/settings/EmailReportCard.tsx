import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Send, Calendar, Loader2, CheckCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface EmailReportCardProps {
  userEmail: string;
}

export function EmailReportCard({ userEmail }: EmailReportCardProps) {
  const [recipientEmail, setRecipientEmail] = useState(userEmail);
  const [frequency, setFrequency] = useState<'weekly' | 'monthly'>('weekly');
  const [isSending, setIsSending] = useState(false);
  const [lastSent, setLastSent] = useState<string | null>(null);

  const handleSendReport = async () => {
    if (!recipientEmail) {
      toast.error('Please enter a recipient email');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsSending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error('Please sign in to send reports');
        return;
      }

      const { data, error } = await supabase.functions.invoke('send-expense-report', {
        body: {
          recipientEmail,
          frequency,
        },
      });

      if (error) {
        throw error;
      }

      if (data?.success) {
        toast.success(`${frequency === 'weekly' ? 'Weekly' : 'Monthly'} report sent to ${recipientEmail}`);
        setLastSent(new Date().toLocaleString());
      } else {
        throw new Error(data?.error || 'Failed to send report');
      }
    } catch (error) {
      console.error('Error sending report:', error);
      toast.error('Failed to send report. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <Card className="card-elevated">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Email Reports</CardTitle>
              <CardDescription>Send expense summaries to any email</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Recipient Email */}
          <div className="space-y-2">
            <Label htmlFor="recipient-email">Recipient Email</Label>
            <Input
              id="recipient-email"
              type="email"
              placeholder="Enter email address"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              className="bg-card"
            />
          </div>

          {/* Frequency Selection */}
          <div className="space-y-2">
            <Label>Report Period</Label>
            <div className="flex gap-2">
              <button
                onClick={() => setFrequency('weekly')}
                className={cn(
                  "flex-1 px-4 py-3 rounded-lg border text-sm font-medium transition-all",
                  frequency === 'weekly'
                    ? "bg-primary text-primary-foreground border-primary shadow-md"
                    : "bg-card text-muted-foreground border-border hover:border-primary/50"
                )}
              >
                <Calendar className="h-4 w-4 mx-auto mb-1" />
                Weekly
                <span className="block text-xs opacity-75">Last 7 days</span>
              </button>
              <button
                onClick={() => setFrequency('monthly')}
                className={cn(
                  "flex-1 px-4 py-3 rounded-lg border text-sm font-medium transition-all",
                  frequency === 'monthly'
                    ? "bg-primary text-primary-foreground border-primary shadow-md"
                    : "bg-card text-muted-foreground border-border hover:border-primary/50"
                )}
              >
                <Calendar className="h-4 w-4 mx-auto mb-1" />
                Monthly
                <span className="block text-xs opacity-75">Last 30 days</span>
              </button>
            </div>
          </div>

          {/* Send Button */}
          <Button
            onClick={handleSendReport}
            disabled={isSending || !recipientEmail}
            className="w-full gap-2"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending Report...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send {frequency === 'weekly' ? 'Weekly' : 'Monthly'} Report
              </>
            )}
          </Button>

          {/* Last Sent Status */}
          {lastSent && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20">
              <CheckCircle className="h-4 w-4 text-primary" />
              <span className="text-sm text-foreground">
                Last sent: {lastSent}
              </span>
            </div>
          )}

          {/* Info */}
          <p className="text-xs text-muted-foreground text-center">
            The report includes expense totals, category breakdowns, phase analysis, and recent transactions.
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
