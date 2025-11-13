import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Eye, EyeOff, Key } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ApiKeysConfigModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  processor: "stripe" | "quickbooks" | "paypal";
  onSuccess: () => void;
}

export function ApiKeysConfigModal({ open, onOpenChange, processor, onSuccess }: ApiKeysConfigModalProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  // Stripe keys
  const [stripeSecretKey, setStripeSecretKey] = useState("");
  const [stripePublishableKey, setStripePublishableKey] = useState("");
  const [showStripeSecret, setShowStripeSecret] = useState(false);
  
  // QuickBooks credentials
  const [quickbooksClientId, setQuickbooksClientId] = useState("");
  const [quickbooksClientSecret, setQuickbooksClientSecret] = useState("");
  const [showQuickbooksSecret, setShowQuickbooksSecret] = useState(false);
  
  // PayPal credentials
  const [paypalClientId, setPaypalClientId] = useState("");
  const [paypalClientSecret, setPaypalClientSecret] = useState("");
  const [showPaypalSecret, setShowPaypalSecret] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      const payload = processor === "stripe"
        ? {
            stripeSecretKey: stripeSecretKey.trim() || null,
            stripePublishableKey: stripePublishableKey.trim() || null,
          }
        : processor === "quickbooks"
        ? {
            quickbooksClientId: quickbooksClientId.trim() || null,
            quickbooksClientSecret: quickbooksClientSecret.trim() || null,
          }
        : {
            paypalClientId: paypalClientId.trim() || null,
            paypalClientSecret: paypalClientSecret.trim() || null,
          };

      await apiRequest("POST", "/api/payment-keys", payload);

      toast({
        title: "Keys Saved",
        description: `Your ${processor === "stripe" ? "Stripe" : processor === "quickbooks" ? "QuickBooks" : "PayPal"} API keys have been securely stored.`,
      });

      // Clear form
      if (processor === "stripe") {
        setStripeSecretKey("");
        setStripePublishableKey("");
      } else if (processor === "quickbooks") {
        setQuickbooksClientId("");
        setQuickbooksClientSecret("");
      } else {
        setPaypalClientId("");
        setPaypalClientSecret("");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Save Failed",
        description: error.message || "Failed to save API keys",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Configure {processor === "stripe" ? "Stripe" : processor === "quickbooks" ? "QuickBooks" : "PayPal"} API Keys
          </DialogTitle>
          <DialogDescription>
            {processor === "stripe"
              ? "Enter your Stripe API keys. These will be encrypted and stored securely."
              : processor === "quickbooks"
              ? "Enter your QuickBooks OAuth credentials. These will be encrypted and stored securely."
              : "Enter your PayPal API credentials. These will be encrypted and stored securely."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {processor === "stripe" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="stripe-publishable-key">Publishable Key</Label>
                <Input
                  id="stripe-publishable-key"
                  data-testid="input-stripe-publishable-key"
                  type="text"
                  placeholder="pk_test_..."
                  value={stripePublishableKey}
                  onChange={(e) => setStripePublishableKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Your Stripe publishable key (starts with pk_)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stripe-secret-key">Secret Key</Label>
                <div className="relative">
                  <Input
                    id="stripe-secret-key"
                    data-testid="input-stripe-secret-key"
                    type={showStripeSecret ? "text" : "password"}
                    placeholder="sk_test_..."
                    value={stripeSecretKey}
                    onChange={(e) => setStripeSecretKey(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowStripeSecret(!showStripeSecret)}
                    data-testid="button-toggle-stripe-secret"
                  >
                    {showStripeSecret ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Your Stripe secret key (starts with sk_)
                </p>
              </div>
            </>
          ) : processor === "quickbooks" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="quickbooks-client-id">Client ID</Label>
                <Input
                  id="quickbooks-client-id"
                  data-testid="input-quickbooks-client-id"
                  type="text"
                  placeholder="Enter QuickBooks Client ID"
                  value={quickbooksClientId}
                  onChange={(e) => setQuickbooksClientId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Your QuickBooks OAuth Client ID from the developer portal
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quickbooks-client-secret">Client Secret</Label>
                <div className="relative">
                  <Input
                    id="quickbooks-client-secret"
                    data-testid="input-quickbooks-client-secret"
                    type={showQuickbooksSecret ? "text" : "password"}
                    placeholder="Enter QuickBooks Client Secret"
                    value={quickbooksClientSecret}
                    onChange={(e) => setQuickbooksClientSecret(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowQuickbooksSecret(!showQuickbooksSecret)}
                    data-testid="button-toggle-quickbooks-secret"
                  >
                    {showQuickbooksSecret ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Your QuickBooks OAuth Client Secret
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="paypal-client-id">Client ID</Label>
                <Input
                  id="paypal-client-id"
                  data-testid="input-paypal-client-id"
                  type="text"
                  placeholder="Enter PayPal Client ID"
                  value={paypalClientId}
                  onChange={(e) => setPaypalClientId(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Your PayPal REST API Client ID from the PayPal Developer Dashboard
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="paypal-client-secret">Client Secret</Label>
                <div className="relative">
                  <Input
                    id="paypal-client-secret"
                    data-testid="input-paypal-client-secret"
                    type={showPaypalSecret ? "text" : "password"}
                    placeholder="Enter PayPal Client Secret"
                    value={paypalClientSecret}
                    onChange={(e) => setPaypalClientSecret(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowPaypalSecret(!showPaypalSecret)}
                    data-testid="button-toggle-paypal-secret"
                  >
                    {showPaypalSecret ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Your PayPal REST API Client Secret
                </p>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            data-testid="button-cancel-keys"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            data-testid="button-save-keys"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Keys"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
