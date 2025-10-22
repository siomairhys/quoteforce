import { useState, useEffect } from "react";
import { Elements, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { Lock, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const stripePublicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
console.log('Stripe Public Key loaded:', stripePublicKey ? 'Yes' : 'No');
const stripePromise = loadStripe(stripePublicKey);

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  tier: "premium" | "vip";
}

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: '#000000',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSmoothing: 'antialiased',
      '::placeholder': {
        color: '#9ca3af',
      },
      ':-webkit-autofill': {
        color: '#000000',
      },
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444',
    },
    complete: {
      color: '#10b981',
      iconColor: '#10b981',
    },
  },
};

function CheckoutForm({ tier, onClose }: { tier: "premium" | "vip", onClose: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
  });

  useEffect(() => {
    console.log('Stripe loaded:', !!stripe);
    console.log('Elements loaded:', !!elements);
  }, [stripe, elements]);

  const tierInfo = {
    premium: {
      name: "Premium",
      price: 29,
      description: "Upgrade to Premium",
    },
    vip: {
      name: "VIP",
      price: 99,
      description: "Upgrade to VIP",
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
      // Create payment intent on your server
      const response = await apiRequest("POST", "/api/subscription/create-payment-intent", {
        tier,
        email: formData.email,
      });
      
      const { clientSecret } = await response.json();

      const cardElement = elements.getElement(CardNumberElement);
      if (!cardElement) {
        throw new Error("Card element not found");
      }

      // Confirm the payment with Stripe Elements
      const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: formData.name,
            email: formData.email,
          },
        },
      });

      if (confirmError) {
        throw new Error(confirmError.message);
      }

      if (paymentIntent && paymentIntent.status === "succeeded") {
        // Update subscription on the server with payment verification
        const subscriptionResponse = await apiRequest("PUT", "/api/subscription", { 
          tier,
          paymentIntentId: paymentIntent.id,
          name: formData.name,
          email: formData.email,
        });
        
        const subscriptionData = await subscriptionResponse.json();
        
        // Save Traffic CRM credentials notification if provided
        if (subscriptionData.trafficCredentials) {
          const notification = {
            id: `traffic-${Date.now()}`,
            type: 'traffic-credentials',
            title: 'Traffic CRM Account Created!',
            message: 'Click here to view your login credentials',
            credentials: subscriptionData.trafficCredentials,
            timestamp: new Date().toISOString(),
            read: false,
          };
          
          // Get existing notifications
          const existingNotifications = JSON.parse(localStorage.getItem('notifications') || '[]');
          existingNotifications.unshift(notification);
          localStorage.setItem('notifications', JSON.stringify(existingNotifications));
          
          // Dispatch custom event to notify navigation component
          window.dispatchEvent(new CustomEvent('notification-added'));
        }
        
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
        
        toast({
          title: "Subscription upgraded!",
          description: subscriptionData.trafficCredentials 
            ? "You are now on the " + tierInfo[tier].name + " plan. Check your notifications for Traffic CRM access!"
            : `You are now on the ${tierInfo[tier].name} plan.`,
        });
        
        // Clear form
        setFormData({
          name: "",
          email: "",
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

      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="name">Card Owner Name</Label>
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
          placeholder="test@incode.com"
          required
          data-testid="input-email"
        />
        <p className="text-xs text-muted-foreground">We'll send your receipt to this email</p>
      </div>

      {/* Card Number - Stripe Element */}
      <div className="space-y-2">
        <Label htmlFor="card-number">Credit Card Number</Label>
        <div className="relative">
          <div 
            className="h-12 w-full rounded-lg border-2 border-input bg-white px-4 py-3"
            data-testid="input-card-number"
          >
            <CardNumberElement 
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
          <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* Expiration, CVV - Stripe Elements */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="expiry">Expiration Date</Label>
          <div 
            className="h-12 w-full rounded-lg border-2 border-input bg-white px-4 py-3"
            data-testid="input-expiry"
          >
            <CardExpiryElement 
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="cvv">CVV</Label>
          <div 
            className="h-12 w-full rounded-lg border-2 border-input bg-white px-4 py-3"
            data-testid="input-cvv"
          >
            <CardCvcElement 
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 h-auto"
        disabled={processing || !stripe}
        data-testid="button-pay-now"
      >
        <Lock className="mr-2 h-4 w-4" />
        {processing ? "Processing..." : `Pay Now - $${tierInfo[tier].price}`}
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
          <Elements stripe={stripePromise}>
            <CheckoutForm tier={tier} onClose={onClose} />
          </Elements>
        </div>
      </DialogContent>
    </Dialog>
  );
}
