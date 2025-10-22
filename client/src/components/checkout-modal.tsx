import { useState, useEffect } from "react";
import { Elements, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { loadStripe, Stripe } from "@stripe/stripe-js";
import { Lock, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

// Initialize Stripe - this will be null until loaded
let stripePromise: Promise<Stripe | null> | null = null;
let stripePublicKey: string | null = null;

// Fetch Stripe public key from server (works in both dev and production)
const fetchStripeKey = async (): Promise<string> => {
  if (stripePublicKey) {
    return stripePublicKey;
  }

  try {
    const response = await fetch('/api/stripe/public-key');
    const data = await response.json();
    
    if (!data.publicKey) {
      throw new Error('No public key returned from server');
    }
    
    stripePublicKey = data.publicKey;
    return data.publicKey;
  } catch (error) {
    console.error("Error fetching Stripe public key:", error);
    throw error;
  }
};

const getStripe = async (): Promise<Stripe | null> => {
  if (!stripePromise) {
    try {
      const key = await fetchStripeKey();
      stripePromise = loadStripe(key);
    } catch (error) {
      console.error("Failed to initialize Stripe:", error);
      return null;
    }
  }
  return stripePromise;
};

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  tier: "premium" | "vip";
}

// Stripe Element styling - production-ready
const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: '#1f2937',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      fontSmoothing: 'antialiased',
      '::placeholder': {
        color: '#9ca3af',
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
  showIcon: true,
};

function CheckoutForm({ tier, onClose, clientSecret }: { tier: "premium" | "vip", onClose: () => void, clientSecret: string }) {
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
      toast({
        title: "Payment system loading",
        description: "Please wait for the payment system to initialize",
        variant: "destructive",
      });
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
      const cardElement = elements.getElement(CardNumberElement);
      if (!cardElement) {
        throw new Error("Card element not found");
      }

      // Confirm the payment with Stripe Elements using the clientSecret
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
          };

          // Store notification in localStorage
          const existingNotifications = localStorage.getItem('notifications');
          const notifications = existingNotifications ? JSON.parse(existingNotifications) : [];
          notifications.push(notification);
          localStorage.setItem('notifications', JSON.stringify(notifications));

          // Show toast notification
          toast({
            title: "Traffic CRM Account Created!",
            description: "Check your notifications for login credentials",
          });
        }

        // Invalidate subscription and user queries to refresh data
        queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });

        toast({
          title: "Payment successful!",
          description: `You've been upgraded to ${tierInfo[tier].name}`,
        });

        onClose();
      }
    } catch (error: any) {
      console.error("Payment error:", error);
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
      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="name">Cardholder Name</Label>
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
        <Label>Credit Card Number</Label>
        <div 
          className="h-11 w-full rounded-md border border-input bg-white px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
          style={{ 
            position: 'relative',
            zIndex: 1,
          }}
          data-testid="input-card-number"
        >
          <CardNumberElement 
            options={CARD_ELEMENT_OPTIONS}
          />
        </div>
      </div>

      {/* Expiration, CVV - Stripe Elements */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Expiration Date</Label>
          <div 
            className="h-11 w-full rounded-md border border-input bg-white px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
            style={{ 
              position: 'relative',
              zIndex: 1,
            }}
            data-testid="input-expiry"
          >
            <CardExpiryElement 
              options={CARD_ELEMENT_OPTIONS}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>CVV</Label>
          <div 
            className="h-11 w-full rounded-md border border-input bg-white px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
            style={{ 
              position: 'relative',
              zIndex: 1,
            }}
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
        disabled={processing || !stripe || !elements}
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
  const [clientSecret, setClientSecret] = useState<string>("");
  const [stripe, setStripe] = useState<Promise<Stripe | null> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const { toast } = useToast();

  // Initialize Stripe when modal opens
  useEffect(() => {
    if (open && !stripe) {
      const initStripe = async () => {
        try {
          const stripeInstance = await getStripe();
          setStripe(Promise.resolve(stripeInstance));
        } catch (err) {
          console.error("Failed to initialize Stripe:", err);
          setError("Failed to initialize payment system.");
        }
      };

      initStripe();
    }
  }, [open, stripe]);

  // Fetch clientSecret when modal opens
  useEffect(() => {
    if (open && !clientSecret && stripe) {
      const createPaymentIntent = async () => {
        setIsLoading(true);
        setError("");
        
        try {
          // Fetch payment intent from server
          const response = await apiRequest("POST", "/api/subscription/create-payment-intent", {
            tier,
            email: "", // We'll get email from the form
          });
          
          const data = await response.json();
          
          if (data.clientSecret) {
            setClientSecret(data.clientSecret);
          } else {
            throw new Error("No client secret returned");
          }
        } catch (err: any) {
          console.error("Failed to initialize payment:", err);
          setError("Failed to initialize payment system. Please try again.");
          toast({
            title: "Payment initialization failed",
            description: "Please close and try again, or contact support",
            variant: "destructive",
          });
        } finally {
          setIsLoading(false);
        }
      };

      createPaymentIntent();
    }
  }, [open, tier, toast, clientSecret, stripe]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setClientSecret("");
      setError("");
      setIsLoading(false);
      setStripe(null);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] p-0 max-h-[90vh] flex flex-col overflow-hidden" data-testid="modal-checkout">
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
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">Loading secure payment...</p>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-sm text-destructive mb-4">{error}</p>
              <Button onClick={onClose} variant="outline">Close</Button>
            </div>
          ) : clientSecret && stripe ? (
            <Elements 
              stripe={stripe} 
              options={{ 
                clientSecret,
                appearance: {
                  theme: 'stripe',
                  variables: {
                    colorPrimary: '#0070f3',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  },
                },
              }}
            >
              <CheckoutForm tier={tier} onClose={onClose} clientSecret={clientSecret} />
            </Elements>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-destructive">Failed to initialize payment. Please try again.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
