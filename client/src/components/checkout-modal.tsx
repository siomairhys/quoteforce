import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Lock, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  tier: "premium" | "vip";
}

interface CheckoutFormData {
  name: string;
  email: string;
}

function CheckoutForm({ tier, onClose, formData }: { tier: "premium" | "vip"; onClose: () => void; formData: CheckoutFormData }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);

  const tierInfo = {
    premium: {
      name: "Premium",
      price: 29,
      description: "Unlock unlimited quotes and API access",
    },
    vip: {
      name: "VIP",
      price: 99,
      description: "Get all Premium features plus unlimited users",
    },
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: window.location.href,
        },
        redirect: "if_required"
      });

      if (error) {
        throw new Error(error.message);
      }

      if (paymentIntent && paymentIntent.status === "succeeded") {
        // Update subscription on the server with payment verification
        await apiRequest("PUT", "/api/subscription", { 
          tier,
          paymentIntentId: paymentIntent.id
        });
        
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
        
        toast({
          title: "Subscription upgraded!",
          description: `You are now on the ${tierInfo[tier].name} plan.`,
        });
        
        onClose();
      }
    } catch (error: any) {
      toast({
        title: "Payment failed",
        description: error.message || "An error occurred during payment",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Tier Info */}
      <div className="bg-muted/50 border border-border rounded-lg p-5 text-center">
        <div className="text-2xl font-bold text-foreground">
          ${tierInfo[tier].price} Monthly Subscription
        </div>
        <div className="text-sm text-muted-foreground mt-1">
          {tierInfo[tier].description}
        </div>
      </div>

      {/* Payment Element */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Payment Information</Label>
        <PaymentElement />
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 h-auto"
        disabled={!stripe || processing}
        data-testid="button-submit-payment"
      >
        <Lock className="mr-2 h-4 w-4" />
        {processing ? "Processing..." : `Secure Payment - $${tierInfo[tier].price}`}
      </Button>

      {/* Security Badges */}
      <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Lock className="h-3 w-3" />
          <span>256-bit SSL Encrypted</span>
        </div>
        <span>•</span>
        <div className="flex items-center gap-1">
          <CreditCard className="h-3 w-3" />
          <span>All Major Cards</span>
        </div>
      </div>
    </form>
  );
}

export function CheckoutModal({ open, onClose, tier }: CheckoutModalProps) {
  const [clientSecret, setClientSecret] = useState("");
  const [formData, setFormData] = useState<CheckoutFormData>({
    name: "",
    email: "",
  });
  const { toast } = useToast();

  const tierInfo = {
    premium: { name: "Premium", price: 29 },
    vip: { name: "VIP", price: 99 },
  };

  const handleSetupPayment = async () => {
    if (!formData.name || !formData.email) {
      toast({
        title: "Missing information",
        description: "Please enter your name and email",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await apiRequest("POST", "/api/subscription/create-payment-intent", {
        tier,
        email: formData.email,
      });
      
      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to setup payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const canProceedToPayment = formData.name && formData.email;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] p-0 max-h-[90vh] flex flex-col" data-testid="modal-checkout">
        <DialogTitle className="sr-only">Secure Checkout</DialogTitle>
        <DialogDescription className="sr-only">
          Complete your subscription upgrade with secure payment processing
        </DialogDescription>
        
        {/* Header */}
        <div className="border-b border-border px-6 py-4 bg-muted/30 shrink-0">
          <div className="text-lg font-semibold text-foreground">
            Complete Your Subscription
          </div>
        </div>

        {/* Form */}
        <div className="px-6 py-4 overflow-y-auto">
          {!clientSecret ? (
            <div className="space-y-4">
              {/* Tier Info */}
              <div className="bg-muted/50 border border-border rounded-lg p-5 text-center">
                <div className="text-2xl font-bold text-foreground">
                  ${tierInfo[tier].price} Monthly Subscription
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  Upgrade to {tierInfo[tier].name}
                </div>
              </div>

              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                  required
                  data-testid="input-name"
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="your.email@example.com"
                  required
                  data-testid="input-email"
                />
                <p className="text-xs text-muted-foreground">We'll send your receipt to this email</p>
              </div>

              {/* Proceed Button */}
              <Button
                onClick={handleSetupPayment}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 h-auto"
                disabled={!canProceedToPayment}
                data-testid="button-proceed-payment"
              >
                Proceed to Payment
              </Button>
            </div>
          ) : (
            <Elements 
              stripe={stripePromise}
              options={{
                clientSecret,
                appearance: {
                  theme: 'stripe',
                  variables: {
                    colorPrimary: 'hsl(271, 76%, 53%)',
                    colorBackground: '#ffffff',
                    colorText: 'hsl(222, 47%, 11%)',
                    colorDanger: 'hsl(0, 84%, 60%)',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", Roboto, sans-serif',
                    borderRadius: '6px',
                  },
                },
              }}
            >
              <CheckoutForm tier={tier} onClose={onClose} formData={formData} />
            </Elements>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
