import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { X, Lock, CreditCard } from "lucide-react";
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

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: 'hsl(222, 47%, 11%)',
      '::placeholder': {
        color: 'hsl(215, 16%, 47%)',
      },
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", Roboto, sans-serif',
    },
    invalid: {
      color: 'hsl(0, 84%, 60%)',
    },
  },
};

function CheckoutForm({ tier, onClose }: { tier: "premium" | "vip"; onClose: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    zipCode: "",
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

    if (!formData.name || !formData.email || !formData.zipCode) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setProcessing(true);

    try {
      // Create payment intent on the server
      const response = await apiRequest("POST", "/api/subscription/create-payment-intent", {
        tier,
        email: formData.email,
      });
      
      const { clientSecret } = await response.json();

      const cardElement = elements.getElement(CardNumberElement);
      if (!cardElement) {
        throw new Error("Card element not found");
      }

      // Confirm the payment
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: formData.name,
            email: formData.email,
            address: {
              postal_code: formData.zipCode,
            },
          },
        },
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

      {/* Card Number */}
      <div className="space-y-2">
        <Label htmlFor="card-number">Credit Card Number</Label>
        <div className="relative">
          <div className="border border-input rounded-md px-3 py-2 bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <CardNumberElement
              id="card-number"
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
          <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        </div>
      </div>

      {/* Expiration, CVV, Zip Code */}
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label htmlFor="card-expiry">Expiration Date</Label>
          <div className="border border-input rounded-md px-3 py-2 bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <CardExpiryElement
              id="card-expiry"
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="card-cvc">CVV</Label>
          <div className="border border-input rounded-md px-3 py-2 bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
            <CardCvcElement
              id="card-cvc"
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="zip-code">Zip Code</Label>
          <Input
            id="zip-code"
            type="text"
            value={formData.zipCode}
            onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
            placeholder="12345"
            required
            data-testid="input-zip-code"
          />
        </div>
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

export function CheckoutModal({ open, onClose, tier }: CheckoutModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] p-0" data-testid="modal-checkout">
        <DialogTitle className="sr-only">Secure Checkout</DialogTitle>
        <DialogDescription className="sr-only">
          Complete your subscription upgrade with secure payment processing
        </DialogDescription>
        
        {/* Header */}
        <div className="border-b border-border px-6 py-4 flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <div className="text-lg font-semibold text-foreground">
              Complete Your Subscription
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-close-modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <div className="px-6 py-4">
          <Elements stripe={stripePromise}>
            <CheckoutForm tier={tier} onClose={onClose} />
          </Elements>
        </div>
      </DialogContent>
    </Dialog>
  );
}