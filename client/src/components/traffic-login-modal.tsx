import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, Check, ExternalLink } from "lucide-react";

interface TrafficLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  credentials: {
    url: string;
    email: string;
    password: string;
  };
}

export function TrafficLoginModal({ isOpen, onClose, credentials }: TrafficLoginModalProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]" data-testid="modal-traffic-login">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            🎉 Traffic CRM Account Created!
          </DialogTitle>
          <DialogDescription>
            Your subscription now includes access to Traffic CRM. Follow these steps to get started.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Step 1 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                1
              </div>
              <h3 className="font-semibold text-sm">Visit Traffic CRM</h3>
            </div>
            <div className="ml-8 space-y-2">
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <code className="text-xs flex-1 text-primary" data-testid="text-traffic-url">
                  {credentials.url}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  onClick={() => window.open(credentials.url, '_blank')}
                  data-testid="button-open-traffic"
                >
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                2
              </div>
              <h3 className="font-semibold text-sm">Login with your credentials</h3>
            </div>
            <div className="ml-8 space-y-2">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Email</p>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <code className="text-xs flex-1" data-testid="text-traffic-email">
                    {credentials.email}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => copyToClipboard(credentials.email, 'email')}
                    data-testid="button-copy-email"
                  >
                    {copiedField === 'email' ? (
                      <Check className="h-3 w-3 text-green-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Password</p>
                <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                  <code className="text-xs flex-1 font-mono" data-testid="text-traffic-password">
                    {credentials.password}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={() => copyToClipboard(credentials.password, 'password')}
                    data-testid="button-copy-password"
                  >
                    {copiedField === 'password' ? (
                      <Check className="h-3 w-3 text-green-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                3
              </div>
              <h3 className="font-semibold text-sm">Change your password</h3>
            </div>
            <div className="ml-8">
              <p className="text-xs text-muted-foreground">
                For security, we recommend changing your password after your first login. You can do this anytime from your Traffic CRM account settings.
              </p>
            </div>
          </div>

          {/* Info box */}
          <div className="p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-md">
            <p className="text-xs text-blue-900 dark:text-blue-100">
              💡 <strong>Tip:</strong> Save these credentials in a secure location. You can access this information anytime from your notifications.
            </p>
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={onClose} data-testid="button-close-modal">
            Close
          </Button>
          <Button
            onClick={() => {
              window.open(credentials.url, '_blank');
              onClose();
            }}
            data-testid="button-goto-traffic"
          >
            Go to Traffic CRM
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
