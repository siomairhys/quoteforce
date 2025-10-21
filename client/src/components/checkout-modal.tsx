import { useState, useEffect } from "react";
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

function CheckoutForm({ tier, onClose, clientSecret }: { tier: "premium" | "vip"; onClose: () => void; clientSecret: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
  });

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

    if (!formData.name || !formData.email) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setProcessing(true);

    try {
      // Confirm the payment using PaymentElement
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          payment_method_data: {
            billing_details: {
              name: formData.name,
              email: formData.email,
            },
          },
        },
        redirect: "if_required",
      });

      if (error) {
        throw new Error(error.message);
      }

      if (paymentIntent.status === "succeeded") {
        // Update subscription on the server
        await apiRequest("PUT", "/api/subscription", { tier });
        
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
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Tier Info */}
      <div className="bg-muted/50 border border-border rounded-lg p-5 text-center">
        <div className="text-2xl font-bold text-foreground">
          ${tierInfo[tier].price} Monthly Subscription
        </div>
        <div className="text-sm text-muted-foreground mt-1">
          {tierInfo[tier].description}
        </div>
      </div>

      {/* Name on Card */}
      <div className="space-y-2">
        <Label htmlFor="name">Name on Card</Label>
        <Input
          id="name"
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="John Doe"
          required
          data-testid="input-card-name"
        />
      </div>

      {/* Email Address */}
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
        <p className="text-xs text-muted-foreground">We'll send your receipt to this email address</p>
      </div>

      {/* Payment Information */}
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
        {processing ? "Processing..." : `Upgrade Now - $${tierInfo[tier].price}`}
      </Button>

      {/* Security Badges */}
      <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground pt-2">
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

function CheckoutFormWrapper({ tier, onClose }: { tier: "premium" | "vip"; onClose: () => void }) {
  const [clientSecret, setClientSecret] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const initializePayment = async () => {
      try {
        // Get the user's email first
        const userResponse = await fetch("/api/auth/me", { credentials: "include" });
        const userData = await userResponse.json();
        const email = userData.user?.email || "";
        setUserEmail(email);

        // Create payment intent
        const response = await apiRequest("POST", "/api/subscription/create-payment-intent", {
          tier,
          email,
        });
        
        const { clientSecret } = await response.json();
        setClientSecret(clientSecret);
      } catch (error: any) {
        toast({
          title: "Setup failed",
          description: error.message || "Failed to initialize payment",
          variant: "destructive",
        });
      }
    };

    initializePayment();
  }, [tier, toast]);

  if (!clientSecret) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CheckoutForm tier={tier} onClose={onClose} clientSecret={clientSecret} />
    </Elements>
  );
}

export function CheckoutModal({ open, onClose, tier }: CheckoutModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] p-0" data-testid="modal-checkout">
        <DialogTitle className="sr-only">Secure Checkout</DialogTitle>
        <DialogDescription className="sr-only">
          Complete your subscription upgrade with secure payment processing
        </DialogDescription>
        
        {/* Header */}
        <div className="border-b border-border px-6 py-4 bg-muted/30">
          <div className="text-lg font-semibold text-foreground">
            Complete Your Subscription
          </div>
        </div>

        {/* Form */}
        <div className="px-6 py-4">
          <CheckoutFormWrapper tier={tier} onClose={onClose} />
        </div>
      </DialogContent>
    </Dialog>
  );
}