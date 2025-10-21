import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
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

export function CheckoutModal({ open, onClose, tier }: CheckoutModalProps) {
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
  });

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

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(" ");
    } else {
      return value;
    }
  };

  const formatExpiryDate = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (v.length >= 2) {
      return v.slice(0, 2) + " / " + v.slice(2, 4);
    }
    return v;
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCardNumber(e.target.value);
    if (formatted.replace(/\s/g, "").length <= 16) {
      setFormData({ ...formData, cardNumber: formatted });
    }
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatExpiryDate(e.target.value);
    setFormData({ ...formData, expiryDate: formatted });
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/gi, "");
    if (value.length <= 4) {
      setFormData({ ...formData, cvv: value });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.cardNumber || !formData.expiryDate || !formData.cvv) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setProcessing(true);

    try {
      const stripe = await stripePromise;
      if (!stripe) {
        throw new Error("Stripe failed to load");
      }

      // Parse expiry date
      const [expMonth, expYear] = formData.expiryDate.split(" / ");
      if (!expMonth || !expYear) {
        throw new Error("Invalid expiry date format");
      }

      // Create payment method with card details (sent directly to Stripe, never to your server)
      const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: {
          number: formData.cardNumber.replace(/\s/g, ""),
          exp_month: parseInt(expMonth),
          exp_year: parseInt("20" + expYear),
          cvc: formData.cvv,
        },
        billing_details: {
          name: formData.name,
          email: formData.email,
        },
      });

      if (pmError) {
        throw new Error(pmError.message);
      }

      // Create payment intent on your server
      const response = await apiRequest("POST", "/api/subscription/create-payment-intent", {
        tier,
        email: formData.email,
      });
      
      const { clientSecret } = await response.json();

      // Confirm the payment with the payment method
      const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethod.id,
      });

      if (confirmError) {
        throw new Error(confirmError.message);
      }

      if (paymentIntent && paymentIntent.status === "succeeded") {
        // Update subscription on the server with payment verification
        await apiRequest("PUT", "/api/subscription", { 
          tier,
          paymentIntentId: paymentIntent.id,
          name: formData.name,
          email: formData.email,
        });
        
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
        
        toast({
          title: "Subscription upgraded!",
          description: `You are now on the ${tierInfo[tier].name} plan.`,
        });
        
        // Clear form
        setFormData({
          name: "",
          email: "",
          cardNumber: "",
          expiryDate: "",
          cvv: "",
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
                placeholder="your.email@example.com"
                required
                data-testid="input-email"
              />
              <p className="text-xs text-muted-foreground">We'll send your receipt to this email</p>
            </div>

            {/* Card Number */}
            <div className="space-y-2">
              <Label htmlFor="card-number">Credit Card Number</Label>
              <div className="relative">
                <Input
                  id="card-number"
                  type="text"
                  value={formData.cardNumber}
                  onChange={handleCardNumberChange}
                  placeholder="1234 5678 9012 3456"
                  required
                  data-testid="input-card-number"
                  className="pr-10"
                />
                <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* Expiration, CVV */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="expiry">Expiration Date</Label>
                <Input
                  id="expiry"
                  type="text"
                  value={formData.expiryDate}
                  onChange={handleExpiryChange}
                  placeholder="MM / YY"
                  required
                  data-testid="input-expiry"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cvv">CVV</Label>
                <Input
                  id="cvv"
                  type="text"
                  value={formData.cvv}
                  onChange={handleCvvChange}
                  placeholder="123"
                  required
                  data-testid="input-cvv"
                />
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 h-auto"
              disabled={processing}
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
