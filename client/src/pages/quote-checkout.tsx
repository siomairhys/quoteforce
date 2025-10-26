import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Elements, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { loadStripe, Stripe } from "@stripe/stripe-js";
import { Lock, CreditCard, ArrowLeft, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { QuoteWithDetails } from "@shared/schema";

// Initialize Stripe
let stripePromise: Promise<Stripe | null> | null = null;
let stripePublicKey: string | null = null;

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

function PaymentForm({ quote, clientSecret, onSuccess, processingFeePercentage }: { quote: QuoteWithDetails, clientSecret: string, onSuccess: () => void, processingFeePercentage: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);
  const [formData, setFormData] = useState({
    name: quote.client.name || "",
    email: quote.client.email || "",
  });

  const quoteTotal = parseFloat(quote.total || "0");
  const processingFee = quoteTotal * (processingFeePercentage / 100);
  const totalWithFee = quoteTotal + processingFee;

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

      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: cardElement,
          billing_details: {
            name: formData.name,
            email: formData.email,
          },
        },
      });

      if (error) {
        toast({
          title: "Payment failed",
          description: error.message,
          variant: "destructive",
        });
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        toast({
          title: "Payment successful!",
          description: "Thank you for your payment.",
        });
        onSuccess();
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      toast({
        title: "Payment error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Billing Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Billing Information</h3>
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="John Doe"
            required
            data-testid="input-billing-name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="john@example.com"
            required
            data-testid="input-billing-email"
          />
        </div>
      </div>

      {/* Payment Details */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Payment Details</h3>
        <div className="space-y-2">
          <Label htmlFor="cardNumber">Card Number</Label>
          <div className="border rounded-md p-3 bg-white">
            <CardNumberElement id="cardNumber" options={CARD_ELEMENT_OPTIONS} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="cardExpiry">Expiration Date</Label>
            <div className="border rounded-md p-3 bg-white">
              <CardExpiryElement id="cardExpiry" options={CARD_ELEMENT_OPTIONS} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cardCvc">CVC</Label>
            <div className="border rounded-md p-3 bg-white">
              <CardCvcElement id="cardCvc" options={CARD_ELEMENT_OPTIONS} />
            </div>
          </div>
        </div>
      </div>

      {/* Security Notice */}
      <div className="bg-muted/50 p-4 rounded-lg flex items-start gap-3">
        <Lock className="h-5 w-5 text-muted-foreground mt-0.5" />
        <div className="text-sm text-muted-foreground">
          <p className="font-medium mb-1">Secure Payment</p>
          <p>Your payment information is encrypted and secure. We never store your card details.</p>
        </div>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={!stripe || processing}
        className="w-full bg-primary hover:bg-primary/90 text-white py-6 text-lg font-semibold"
        data-testid="button-submit-payment"
      >
        {processing ? (
          "Processing..."
        ) : (
          <>
            <CreditCard className="h-5 w-5 mr-2" />
            Pay ${totalWithFee.toFixed(2)}
          </>
        )}
      </Button>
    </form>
  );
}

export default function QuoteCheckout() {
  const [, params] = useRoute("/checkout/:token");
  const token = params?.token;
  const { toast } = useToast();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [stripeLoaded, setStripeLoaded] = useState(false);
  const [processingFeePercentage, setProcessingFeePercentage] = useState<number>(5.0);

  // Fetch quote by token
  const { data: quoteData, isLoading: quoteLoading, error: quoteError } = useQuery({
    queryKey: ["/api/quotes/public", token],
    enabled: !!token,
  });

  const quote = (quoteData as any)?.quote as QuoteWithDetails | undefined;

  // Fetch processing fee setting
  useEffect(() => {
    const fetchProcessingFee = async () => {
      try {
        const response = await fetch("/api/admin/system-settings/processing_fee_percentage");
        if (response.ok) {
          const data = await response.json();
          setProcessingFeePercentage(parseFloat(data.value) || 5.0);
        }
      } catch (error) {
        console.error("Error fetching processing fee:", error);
      }
    };
    fetchProcessingFee();
  }, []);

  // Initialize Stripe
  useEffect(() => {
    getStripe().then((stripe) => {
      if (stripe) {
        setStripeLoaded(true);
      }
    });
  }, []);

  // Create payment intent only when quote is approved (e-signed)
  useEffect(() => {
    if (quote && quote.status === "approved" && !clientSecret && !paymentSuccess) {
      createPaymentIntent();
    }
  }, [quote]);

  const createPaymentIntent = async () => {
    try {
      const response = await apiRequest("POST", "/api/quotes/create-payment-intent", {
        quoteId: quote?.id,
      });
      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      toast({
        title: "Error",
        description: "Failed to initialize payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (quoteLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading quote details...</p>
        </div>
      </div>
    );
  }

  if (quoteError || !quote) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-destructive">Quote Not Found</CardTitle>
            <CardDescription>
              The quote you're trying to pay for could not be found or has expired.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => window.location.href = "/"}
              variant="outline"
              className="w-full"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (paymentSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Payment Successful!</CardTitle>
            <CardDescription>
              Thank you for your payment. You will receive a confirmation email shortly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Quote Number:</span>
                  <span className="font-medium">{quote.number}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Amount Paid:</span>
                  <span className="font-medium">${parseFloat(quote.total || "0").toFixed(2)}</span>
                </div>
              </div>
              <Button
                onClick={() => window.location.href = "/"}
                className="w-full"
              >
                Done
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const quoteTotal = parseFloat(quote.total || "0");
  const processingFee = quoteTotal * (processingFeePercentage / 100);
  const totalWithFee = quoteTotal + processingFee;

  // Check if quote requires e-signature before payment
  if (quote.status === "pending") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="text-orange-600">E-Signature Required</CardTitle>
            <CardDescription>
              This quote requires your electronic signature before payment can be processed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg">
              <p className="text-sm text-orange-800">
                Please review and e-sign the quote first. Once signed, you'll be able to proceed with payment.
              </p>
            </div>
            <div className="bg-muted/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Quote Number:</span>
                <span className="font-medium">{quote.number}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount:</span>
                <span className="font-medium">${quoteTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status:</span>
                <span className="font-medium text-orange-600">Awaiting Signature</span>
              </div>
            </div>
            <Button
              onClick={() => window.history.back()}
              variant="outline"
              className="w-full"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Secure Checkout</CardTitle>
            <CardDescription>
              Complete your payment for Quote #{quote.number}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Order Summary */}
            <div className="bg-muted/50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold">Order Summary</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Quote Amount:</span>
                  <span className="font-medium">${quoteTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Processing Fee ({processingFeePercentage}%):</span>
                  <span className="font-medium">${processingFee.toFixed(2)}</span>
                </div>
                <div className="h-px bg-border"></div>
                <div className="flex justify-between font-semibold">
                  <span>Total:</span>
                  <span className="text-lg">${totalWithFee.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Form */}
            {stripeLoaded && clientSecret ? (
              <Elements stripe={getStripe()}>
                <PaymentForm 
                  quote={quote} 
                  clientSecret={clientSecret} 
                  processingFeePercentage={processingFeePercentage}
                  onSuccess={() => setPaymentSuccess(true)} 
                />
              </Elements>
            ) : (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Initializing payment system...</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
