import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Loader2, AlertCircle, DollarSign } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface QuoteWithDetails {
  id: string;
  title: string;
  total: string;
  client: {
    name: string;
    email: string;
    company?: string;
  };
  signedAt: string;
  paidAt?: string;
}

interface PaymentPageData {
  quote: QuoteWithDetails;
  alreadyPaid: boolean;
  paidAt?: string;
  requiresSignature?: boolean;
}

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: '16px',
      color: '#1f2937',
      fontFamily: 'system-ui, -apple-system, sans-serif',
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

function CheckoutForm({ quoteId, token, total, clientEmail, clientSecret, onSuccess }: { quoteId: string; token: string; total: string; clientEmail: string; clientSecret: string; onSuccess: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardholderName, setCardholderName] = useState("");
  const [email, setEmail] = useState(clientEmail);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    if (!cardholderName.trim()) {
      setError("Please enter the cardholder name");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const cardNumberElement = elements.getElement(CardNumberElement);
      
      if (!cardNumberElement) {
        setError("Card information is required");
        setIsProcessing(false);
        return;
      }

      const { error: paymentMethodError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardNumberElement,
        billing_details: {
          name: cardholderName,
          email: email,
        },
      });

      if (paymentMethodError) {
        setError(paymentMethodError.message || "An error occurred");
        setIsProcessing(false);
        return;
      }

      const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
        clientSecret,
        {
          payment_method: paymentMethod.id,
        }
      );

      if (confirmError) {
        setError(confirmError.message || "An error occurred");
        setIsProcessing(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Mark quote as paid
        const response = await apiRequest('POST', `/api/pay-quote/${token}/complete`, {
          paymentIntentId: paymentIntent.id
        });

        if (response.ok) {
          onSuccess();
        } else {
          setError("Payment succeeded but failed to update quote. Please contact support.");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Cardholder Name */}
      <div className="space-y-2">
        <Label htmlFor="cardholder-name" className="text-sm font-medium">
          Cardholder Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="cardholder-name"
          data-testid="input-cardholder-name"
          placeholder="John Doe"
          value={cardholderName}
          onChange={(e) => setCardholderName(e.target.value)}
          className="w-full"
        />
      </div>

      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium">
          Email <span className="text-red-500">*</span>
        </Label>
        <Input
          id="email"
          type="email"
          data-testid="input-email"
          placeholder="john@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full"
        />
      </div>

      {/* Card Number */}
      <div className="space-y-2">
        <Label htmlFor="card-number" className="text-sm font-medium">
          Card Number <span className="text-red-500">*</span>
        </Label>
        <div 
          className="h-11 w-full rounded-md border border-input bg-white px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
          style={{ position: 'relative', zIndex: 1 }}
          data-testid="stripe-card-number"
        >
          <CardNumberElement options={CARD_ELEMENT_OPTIONS} />
        </div>
      </div>

      {/* Expiry and CVC */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="card-expiry" className="text-sm font-medium">
            Expiry Date <span className="text-red-500">*</span>
          </Label>
          <div 
            className="h-11 w-full rounded-md border border-input bg-white px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
            style={{ position: 'relative', zIndex: 1 }}
            data-testid="stripe-card-expiry"
          >
            <CardExpiryElement options={CARD_ELEMENT_OPTIONS} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="card-cvc" className="text-sm font-medium">
            CVC <span className="text-red-500">*</span>
          </Label>
          <div 
            className="h-11 w-full rounded-md border border-input bg-white px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
            style={{ position: 'relative', zIndex: 1 }}
            data-testid="stripe-card-cvc"
          >
            <CardCvcElement options={CARD_ELEMENT_OPTIONS} />
          </div>
        </div>
      </div>
      
      {error && (
        <div className="rounded-md bg-destructive/15 p-3 flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <Button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full"
        size="lg"
        data-testid="button-submit-payment"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <DollarSign className="mr-2 h-4 w-4" />
            Pay ${parseFloat(total).toFixed(2)}
          </>
        )}
      </Button>
    </form>
  );
}

function QuickBooksCheckoutForm({ token, total, clientName, clientEmail, onSuccess }: { token: string; total: string; clientName: string; clientEmail: string; onSuccess: () => void }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    cardholderName: clientName || "",
    cardNumber: "",
    expMonth: "",
    expYear: "",
    cvc: "",
    address: "",
    city: "",
    state: "",
    zip: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);

    try {
      // Step 1: Tokenize card with QuickBooks
      const tokenResponse = await apiRequest('POST', '/api/quickbooks/create-token', {
        paymentToken: token,
        card: {
          name: formData.cardholderName,
          number: formData.cardNumber.replace(/\s/g, ''),
          expMonth: formData.expMonth,
          expYear: formData.expYear,
          cvc: formData.cvc,
          address: {
            streetAddress: formData.address,
            city: formData.city,
            region: formData.state,
            postalCode: formData.zip,
            country: 'US',
          },
        },
      });

      const tokenData = await tokenResponse.json();
      if (!tokenData.token) {
        throw new Error('Failed to tokenize card');
      }

      // Step 2: Create charge with QuickBooks
      const chargeResponse = await apiRequest('POST', '/api/quickbooks/create-charge', {
        paymentToken: token,
        cardToken: tokenData.token,
        amount: parseFloat(total).toFixed(2),
      });

      const chargeData = await chargeResponse.json();
      if (chargeData.success) {
        onSuccess();
      } else {
        throw new Error('Payment failed');
      }
    } catch (err: any) {
      console.error('QuickBooks payment error:', err);
      setError(err.message || 'Payment failed. Please check your card details and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="qb-cardholder-name">Cardholder Name</Label>
        <Input
          id="qb-cardholder-name"
          value={formData.cardholderName}
          onChange={(e) => setFormData({ ...formData, cardholderName: e.target.value })}
          placeholder="John Doe"
          required
          data-testid="input-cardholder-name"
        />
      </div>

      <div>
        <Label htmlFor="qb-card-number">Card Number</Label>
        <Input
          id="qb-card-number"
          value={formData.cardNumber}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
            setFormData({ ...formData, cardNumber: value });
          }}
          placeholder="4111 1111 1111 1111"
          maxLength={19}
          required
          data-testid="input-card-number"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="qb-exp-month">Month</Label>
          <Input
            id="qb-exp-month"
            value={formData.expMonth}
            onChange={(e) => setFormData({ ...formData, expMonth: e.target.value })}
            placeholder="12"
            maxLength={2}
            required
            data-testid="input-exp-month"
          />
        </div>
        <div>
          <Label htmlFor="qb-exp-year">Year</Label>
          <Input
            id="qb-exp-year"
            value={formData.expYear}
            onChange={(e) => setFormData({ ...formData, expYear: e.target.value })}
            placeholder="2025"
            maxLength={4}
            required
            data-testid="input-exp-year"
          />
        </div>
        <div>
          <Label htmlFor="qb-cvc">CVC</Label>
          <Input
            id="qb-cvc"
            value={formData.cvc}
            onChange={(e) => setFormData({ ...formData, cvc: e.target.value })}
            placeholder="123"
            maxLength={4}
            required
            data-testid="input-cvc"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="qb-address">Billing Address</Label>
        <Input
          id="qb-address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder="123 Main St"
          required
          data-testid="input-address"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-1">
          <Label htmlFor="qb-city">City</Label>
          <Input
            id="qb-city"
            value={formData.city}
            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            placeholder="San Francisco"
            required
            data-testid="input-city"
          />
        </div>
        <div>
          <Label htmlFor="qb-state">State</Label>
          <Input
            id="qb-state"
            value={formData.state}
            onChange={(e) => setFormData({ ...formData, state: e.target.value })}
            placeholder="CA"
            maxLength={2}
            required
            data-testid="input-state"
          />
        </div>
        <div>
          <Label htmlFor="qb-zip">ZIP</Label>
          <Input
            id="qb-zip"
            value={formData.zip}
            onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
            placeholder="94102"
            maxLength={10}
            required
            data-testid="input-zip"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-3 flex items-start gap-2 text-sm text-destructive">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <Button
        type="submit"
        disabled={isProcessing}
        className="w-full"
        size="lg"
        data-testid="button-submit-payment-quickbooks"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <DollarSign className="mr-2 h-4 w-4" />
            Pay ${parseFloat(total).toFixed(2)}
          </>
        )}
      </Button>
    </form>
  );
}

export default function PaymentPage() {
  const { token } = useParams();
  const [location, navigate] = useLocation();
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Read processor query parameter
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  const processorParam = searchParams.get('processor');
  const processor = processorParam || 'stripe';
  
  // Fetch quote by payment token (always run this hook)
  const { data, isLoading, error } = useQuery<PaymentPageData>({
    queryKey: [`/api/pay-quote/${token}`],
    retry: false,
    enabled: !!processorParam, // Only fetch if processor param exists
  });
  
  // If no processor parameter provided, redirect to ChoosePaymentMethod
  useEffect(() => {
    if (!processorParam) {
      navigate(`/choose-payment/${token}`);
    }
  }, [processorParam, token, navigate]);

  // Fetch Stripe public key only if using Stripe
  useEffect(() => {
    if (processor === 'stripe' && processorParam) {
      fetch('/api/stripe/public-key')
        .then(res => res.json())
        .then(data => {
          setStripePromise(loadStripe(data.publicKey));
        })
        .catch(err => {
          console.error('Failed to load Stripe key:', err);
          setPaymentError('Failed to initialize payment system. Please try again later.');
        });
    }
  }, [processor, processorParam]);
  
  // Return early with loading spinner if redirecting
  if (!processorParam) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Create payment intent when quote data is loaded (Stripe only)
  useEffect(() => {
    if (processor === 'stripe' && data?.quote && !data.alreadyPaid && !clientSecret && !paymentError) {
      console.log('Creating payment intent for quote:', data.quote.id);
      fetch('/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round(parseFloat(data.quote.total) * 100),
          metadata: {
            quoteId: data.quote.id,
            paymentToken: token
          }
        })
      })
        .then(async res => {
          const result = await res.json();
          if (!res.ok) {
            throw new Error(result.message || 'Failed to create payment');
          }
          return result;
        })
        .then(result => {
          console.log('Payment intent result:', result);
          if (result.clientSecret) {
            console.log('Setting clientSecret:', result.clientSecret);
            setClientSecret(result.clientSecret);
          } else {
            setPaymentError('Failed to initialize payment. Please contact support.');
          }
        })
        .catch(err => {
          console.error('Failed to create payment intent:', err);
          setPaymentError(err.message || 'Failed to initialize payment. Please try again later.');
        });
    }
  }, [processor, data, token, clientSecret, paymentError]);
  
  // Debug render state
  useEffect(() => {
    console.log('Payment Page State:', {
      hasStripePromise: !!stripePromise,
      hasClientSecret: !!clientSecret,
      clientSecret: clientSecret?.substring(0, 20) + '...',
      paymentError,
    });
  }, [stripePromise, clientSecret, paymentError]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !data?.quote) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-destructive/10 p-3">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
            </div>
            <CardTitle className="text-center">Payment Link Invalid</CardTitle>
            <CardDescription className="text-center">
              {error instanceof Error ? error.message : "This payment link is invalid or has expired."}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const quote = data.quote;

  // Already paid
  if (data.alreadyPaid || quote.paidAt) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-green-100 p-3">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-center">Already Paid</CardTitle>
            <CardDescription className="text-center">
              This quote has already been paid on {new Date(quote.paidAt!).toLocaleDateString()}.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Requires signature first
  if (data.requiresSignature) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-yellow-100 p-3">
                <AlertCircle className="h-8 w-8 text-yellow-600" />
              </div>
            </div>
            <CardTitle className="text-center">Signature Required</CardTitle>
            <CardDescription className="text-center">
              This quote must be signed before payment can be made.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Payment initialization error
  if (paymentError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-destructive/10 p-3">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
            </div>
            <CardTitle className="text-center">Payment Error</CardTitle>
            <CardDescription className="text-center">
              {paymentError}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center">
              Please contact support for assistance.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Payment successful
  if (paymentSuccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-green-100 p-3 animate-scale-in">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-center text-2xl">Payment Successful!</CardTitle>
            <CardDescription className="text-center text-base mt-2">
              Thank you for your payment. Your quote has been marked as paid.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Quote:</span>
                <span className="font-medium">{quote.title}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount Paid:</span>
                <span className="font-medium">${parseFloat(quote.total).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Payment form
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Complete Payment</CardTitle>
          <CardDescription>
            Review and complete your payment for this quote
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Quote Details */}
          <div className="bg-muted rounded-lg p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-medium">{quote.title}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {quote.client.company && `${quote.client.company} • `}
                  {quote.client.name}
                </p>
              </div>
            </div>
            <div className="border-t pt-3 flex justify-between items-center">
              <span className="text-lg font-semibold">Total Amount</span>
              <span className="text-2xl font-bold text-primary" data-testid="text-total-amount">
                ${parseFloat(quote.total).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Payment Form - Switch based on processor */}
          {processor === 'stripe' && stripePromise && clientSecret ? (
            <Elements stripe={stripePromise}>
              <CheckoutForm
                quoteId={quote.id}
                token={token!}
                total={quote.total}
                clientEmail={quote.client.email}
                clientSecret={clientSecret}
                onSuccess={() => setPaymentSuccess(true)}
              />
            </Elements>
          ) : processor === 'stripe' ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : processor === 'quickbooks' ? (
            <QuickBooksCheckoutForm
              token={token!}
              total={quote.total}
              clientName={quote.client.name}
              clientEmail={quote.client.email}
              onSuccess={() => setPaymentSuccess(true)}
            />
          ) : (
            <div className="rounded-md bg-destructive/15 p-4 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium text-destructive">Unknown Payment Method</p>
                <p className="text-sm text-destructive/80 mt-1">
                  The selected payment method is not recognized. Please contact support.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
