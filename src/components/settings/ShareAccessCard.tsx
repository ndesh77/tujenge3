import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  UserPlus, 
  Mail, 
  Eye, 
  MessageSquare, 
  Pencil,
  Trash2,
  Check,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useSharedAccess, AccessRole, SharedAccessEntry } from '@/hooks/useSharedAccess';

const roleIcons = {
  viewer: Eye,
  commenter: MessageSquare,
  editor: Pencil,
};

const roleColors = {
  viewer: 'bg-muted text-muted-foreground',
  commenter: 'bg-action/10 text-action',
  editor: 'bg-primary/10 text-primary',
};

const roleDescriptions = {
  viewer: 'Can view expenses only',
  commenter: 'Can view and add comments',
  editor: 'Can view and edit expenses',
};

const statusColors = {
  pending: 'bg-warning/10 text-warning border-warning/20',
  accepted: 'bg-success/10 text-success border-success/20',
  declined: 'bg-destructive/10 text-destructive border-destructive/20',
};

const statusIcons = {
  pending: Clock,
  accepted: CheckCircle2,
  declined: XCircle,
};

interface SharedAccessRowProps {
  entry: SharedAccessEntry;
  onUpdateRole: (id: string, role: AccessRole) => Promise<boolean>;
  onRevoke: (id: string) => Promise<boolean>;
}

function SharedAccessRow({ entry, onUpdateRole, onRevoke }: SharedAccessRowProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const RoleIcon = roleIcons[entry.role];
  const StatusIcon = statusIcons[entry.status as keyof typeof statusIcons];

  const handleRoleChange = async (role: AccessRole) => {
    setIsUpdating(true);
    await onUpdateRole(entry.id, role);
    setIsUpdating(false);
  };

  const handleRevoke = async () => {
    setIsRevoking(true);
    await onRevoke(entry.id);
    setIsRevoking(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/30 border border-border"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${roleColors[entry.role]}`}>
          <RoleIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground truncate">
            {entry.shared_with_email}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <Badge variant="outline" className={`text-xs ${statusColors[entry.status as keyof typeof statusColors]}`}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {entry.status}
            </Badge>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <Select 
          value={entry.role} 
          onValueChange={handleRoleChange}
          disabled={isUpdating}
        >
          <SelectTrigger className="w-[110px] h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="viewer">
              <span className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5" />
                Viewer
              </span>
            </SelectItem>
            <SelectItem value="commenter">
              <span className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5" />
                Commenter
              </span>
            </SelectItem>
            <SelectItem value="editor">
              <span className="flex items-center gap-2">
                <Pencil className="h-3.5 w-3.5" />
                Editor
              </span>
            </SelectItem>
          </SelectContent>
        </Select>
        
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:text-destructive"
          onClick={handleRevoke}
          disabled={isRevoking}
        >
          {isRevoking ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </Button>
      </div>
    </motion.div>
  );
}

interface InvitationRowProps {
  entry: SharedAccessEntry;
  onAccept: (id: string) => Promise<boolean>;
  onDecline: (id: string) => Promise<boolean>;
}

function InvitationRow({ entry, onAccept, onDecline }: InvitationRowProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const RoleIcon = roleIcons[entry.role];

  const handleAccept = async () => {
    setIsProcessing(true);
    await onAccept(entry.id);
    setIsProcessing(false);
  };

  const handleDecline = async () => {
    setIsProcessing(true);
    await onDecline(entry.id);
    setIsProcessing(false);
  };

  if (entry.status !== 'pending') {
    return null;
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-action/5 border border-action/20"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${roleColors[entry.role]}`}>
          <RoleIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            New invitation
          </p>
          <p className="text-xs text-muted-foreground">
            Access as <span className="font-medium">{entry.role}</span>
          </p>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-destructive hover:text-destructive"
          onClick={handleDecline}
          disabled={isProcessing}
        >
          <X className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          className="h-8"
          onClick={handleAccept}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
        </Button>
      </div>
    </motion.div>
  );
}

export function ShareAccessCard() {
  const { 
    sharedByMe, 
    sharedWithMe, 
    isLoading,
    shareAccess, 
    updateRole, 
    revokeAccess,
    acceptInvitation,
    declineInvitation 
  } = useSharedAccess();

  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AccessRole>('viewer');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pendingInvitations = sharedWithMe.filter(e => e.status === 'pending');
  const acceptedShares = sharedWithMe.filter(e => e.status === 'accepted');

  const handleShare = async () => {
    if (!email.trim()) return;
    setIsSubmitting(true);
    const success = await shareAccess(email.trim(), role);
    if (success) {
      setEmail('');
      setRole('viewer');
      setShowAddForm(false);
    }
    setIsSubmitting(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && email.trim() && !isSubmitting) {
      e.preventDefault();
      handleShare();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="card-elevated p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-action/10 flex items-center justify-center">
            <Users className="h-5 w-5 text-action" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Share Access</h3>
            <p className="text-sm text-muted-foreground">
              Invite others to collaborate on your expenses
            </p>
          </div>
        </div>
        {!showAddForm && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setShowAddForm(true)}
            className="gap-2"
          >
            <UserPlus className="h-4 w-4" />
            Invite
          </Button>
        )}
      </div>

      {/* Summary badges */}
      {(sharedByMe.length > 0 || acceptedShares.length > 0) && !showAddForm && (
        <div className="flex flex-wrap gap-2 mb-4">
          {sharedByMe.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {sharedByMe.length} shared by you
            </Badge>
          )}
          {acceptedShares.length > 0 && (
            <Badge variant="outline" className="text-xs border-success/30 text-success">
              {acceptedShares.length} shared with you
            </Badge>
          )}
        </div>
      )}

      {/* Pending Invitations for me */}
      {pendingInvitations.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
            Pending Invitations
          </p>
          <div className="space-y-2">
            <AnimatePresence>
              {pendingInvitations.map(entry => (
                <InvitationRow
                  key={entry.id}
                  entry={entry}
                  onAccept={acceptInvitation}
                  onDecline={declineInvitation}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Add Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 p-4 rounded-lg border border-dashed border-primary/30 bg-primary/5 space-y-3"
          >
            <div>
              <Label htmlFor="email" className="text-sm font-medium">Email Address</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="colleague@example.com"
                  className="flex-1"
                  autoFocus
                  autoComplete="email"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                They'll receive an email invitation to access your expenses
              </p>
            </div>
            
            <div>
              <Label className="text-sm">Permission Level</Label>
              <div className="grid grid-cols-3 gap-2 mt-1.5">
                {(['viewer', 'commenter', 'editor'] as AccessRole[]).map((r) => {
                  const Icon = roleIcons[r];
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`flex flex-col items-center gap-1 p-3 rounded-lg border transition-all ${
                        role === r 
                          ? 'border-primary bg-primary/10' 
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${role === r ? 'text-primary' : 'text-muted-foreground'}`} />
                      <span className={`text-xs font-medium capitalize ${role === r ? 'text-primary' : 'text-muted-foreground'}`}>
                        {r}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {roleDescriptions[role]}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
              <Button 
                size="sm" 
                onClick={handleShare} 
                disabled={!email || isSubmitting}
                className="gap-2"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Send Invite
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shared by me list */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : sharedByMe.length > 0 ? (
          <>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              People with access ({sharedByMe.length})
            </p>
            <AnimatePresence>
              {sharedByMe.map(entry => (
                <SharedAccessRow
                  key={entry.id}
                  entry={entry}
                  onUpdateRole={updateRole}
                  onRevoke={revokeAccess}
                />
              ))}
            </AnimatePresence>
          </>
        ) : !showAddForm ? (
          <div className="text-center py-6 text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No shared access yet</p>
            <p className="text-xs mt-1">Invite someone to share your expenses</p>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
