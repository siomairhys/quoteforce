import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, CardNumberElement, CardExpiryElement, CardCvcElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { loadScript } from "@paypal/paypal-js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Loader2, AlertCircle, DollarSign, CreditCard, Building2, Download } from "lucide-react";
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

function PayPalCheckoutForm({ token, total, quoteId, onSuccess }: { token: string; total: string; quoteId: string; onSuccess: () => void }) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const paypalContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initPayPal = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch PayPal client ID from backend
        const clientIdResponse = await fetch(`/api/paypal/client-id/${token}`);
        if (!clientIdResponse.ok) {
          const errorData = await clientIdResponse.json().catch(() => ({ message: "Failed to fetch PayPal configuration" }));
          throw new Error(errorData.message || "Failed to fetch PayPal configuration");
        }
        const { clientId } = await clientIdResponse.json();

        // Check if PayPal SDK is already loaded to prevent double-loading
        let paypal = (window as any).paypal;
        
        if (!paypal) {
          // Load PayPal SDK with the fetched client ID only if not already loaded
          paypal = await loadScript({
            clientId,
            currency: "USD",
            intent: "capture",
          });
        }

        if (!paypal || !paypal.Buttons) {
          throw new Error("PayPal SDK failed to load");
        }

        // Render PayPal buttons
        paypal.Buttons({
          // Create order on the server
          createOrder: async () => {
            try {
              // apiRequest returns Response object
              const response = await apiRequest('POST', '/api/paypal/create-order', {
                paymentToken: token,
              });
              
              const data = await response.json();
              
              if (!data?.orderId) {
                throw new Error("Failed to create PayPal order - missing order ID");
              }
              
              return data.orderId;
            } catch (err: any) {
              console.error("Error creating PayPal order:", err);
              setError(err.message || "Failed to create payment order");
              throw err;
            }
          },

          // Capture payment on approval
          onApprove: async (data: any) => {
            try {
              // apiRequest returns Response object
              const response = await apiRequest('POST', '/api/paypal/capture-order', {
                paymentToken: token,
                orderId: data.orderID,
              });
              
              const result = await response.json();
              
              if (result?.success) {
                onSuccess();
              } else {
                throw new Error(result?.message || "Payment capture failed");
              }
            } catch (err: any) {
              console.error("Error capturing PayPal payment:", err);
              setError(err.message || "Payment failed. Please try again.");
            }
          },

          // Handle errors
          onError: (err: any) => {
            console.error("PayPal error:", err);
            setError("An error occurred with PayPal. Please try again.");
          },

          // Style options
          style: {
            layout: "vertical",
            color: "gold",
            shape: "rect",
            label: "paypal",
          },
        }).render(paypalContainerRef.current!);

        setIsLoading(false);
      } catch (err: any) {
        console.error("PayPal initialization error:", err);
        setError(err.message || "Failed to initialize PayPal. Please try again.");
        setIsLoading(false);
      }
    };

    initPayPal();

    // Cleanup function to prevent double-loading
    return () => {
      if (paypalContainerRef.current) {
        paypalContainerRef.current.innerHTML = '';
      }
    };
  }, [token, total, quoteId, onSuccess]);

  if (error) {
    return (
      <div className="rounded-md bg-destructive/15 p-4 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-medium text-destructive">Payment Error</p>
          <p className="text-sm text-destructive/80 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2 text-sm text-muted-foreground">Loading PayPal...</span>
        </div>
      )}
      <div ref={paypalContainerRef} data-testid="paypal-button-container" />
    </div>
  );
}

function QuickBooksCheckoutForm({ token, total, clientName, clientEmail, onSuccess }: { token: string; total: string; clientName: string; clientEmail: string; onSuccess: (isAch?: boolean) => void }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'ach'>('card');
  
  // Card payment form data
  const [cardData, setCardData] = useState({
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

  // ACH payment form data
  const [achData, setAchData] = useState({
    accountHolderName: clientName || "",
    accountNumber: "",
    routingNumber: "",
    accountType: "PERSONAL_CHECKING",
    phone: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);

    try {
      if (paymentMethod === 'card') {
        // Card payment flow - tokenize directly with QuickBooks (PCI compliant, no OAuth needed)
        const qbEnvironment = import.meta.env.VITE_QUICKBOOKS_ENVIRONMENT || 'sandbox';
        const qbBaseUrl = qbEnvironment === 'sandbox' 
          ? 'https://sandbox.api.intuit.com' 
          : 'https://api.intuit.com';
        
        // Tokenize card directly with QuickBooks (client-side, no server involvement)
        const tokenResponse = await fetch(`${qbBaseUrl}/quickbooks/v4/payments/tokens`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            card: {
              name: cardData.cardholderName,
              number: cardData.cardNumber.replace(/\s/g, ''),
              expMonth: cardData.expMonth.padStart(2, '0'),
              expYear: cardData.expYear,
              cvc: cardData.cvc,
              address: {
                streetAddress: cardData.address,
                city: cardData.city,
                region: cardData.state,
                country: 'US',
                postalCode: cardData.zip,
              },
            },
          }),
        });

        if (!tokenResponse.ok) {
          const errorData = await tokenResponse.json().catch(() => null);
          console.error('QuickBooks tokenization error:', errorData);
          throw new Error(errorData?.errors?.[0]?.message || 'Failed to tokenize card');
        }

        const tokenData = await tokenResponse.json();
        if (!tokenData.value) {
          throw new Error('Failed to tokenize card');
        }

        // Now use the token to create a charge (server-side with OAuth)
        const chargeResponse = await apiRequest('POST', '/api/quickbooks/create-charge', {
          paymentToken: token,
          cardToken: tokenData.value,
          amount: parseFloat(total).toFixed(2),
        });

        const chargeData = await chargeResponse.json();
        if (chargeData.success) {
          onSuccess(false); // Card payment
        } else {
          throw new Error('Payment failed');
        }
      } else {
        // ACH payment flow
        const achResponse = await apiRequest('POST', '/api/quickbooks/create-ach-charge', {
          paymentToken: token,
          bankAccount: {
            name: achData.accountHolderName,
            accountNumber: achData.accountNumber,
            routingNumber: achData.routingNumber,
            accountType: achData.accountType,
            phone: achData.phone,
          },
          amount: parseFloat(total).toFixed(2),
        });

        const achResult = await achResponse.json();
        if (achResult.success) {
          onSuccess(true); // ACH payment (pending settlement)
        } else {
          throw new Error(achResult.message || 'ACH payment failed');
        }
      }
    } catch (err: any) {
      console.error('QuickBooks payment error:', err);
      setError(err.message || 'Payment failed. Please check your payment details and try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Payment Method Selector */}
      <div className="space-y-3">
        <Label>Payment Method</Label>
        <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as 'card' | 'ach')}>
          <div className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-muted">
            <RadioGroupItem value="card" id="payment-card" />
            <Label htmlFor="payment-card" className="flex items-center gap-2 cursor-pointer flex-1">
              <CreditCard className="h-4 w-4" />
              <span>Credit or Debit Card</span>
            </Label>
          </div>
          <div className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-muted">
            <RadioGroupItem value="ach" id="payment-ach" />
            <Label htmlFor="payment-ach" className="flex items-center gap-2 cursor-pointer flex-1">
              <Building2 className="h-4 w-4" />
              <div className="flex-1">
                <div>Bank Account (ACH)</div>
                <div className="text-xs text-muted-foreground font-normal">Processing time: 2-5 business days</div>
              </div>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Card Payment Fields */}
      <div className={paymentMethod === 'card' ? 'space-y-4' : 'hidden'}>
          <div>
            <Label htmlFor="qb-cardholder-name">Cardholder Name</Label>
            <Input
              id="qb-cardholder-name"
              value={cardData.cardholderName}
              onChange={(e) => setCardData({ ...cardData, cardholderName: e.target.value })}
              placeholder="John Doe"
              required={paymentMethod === 'card'}
              disabled={paymentMethod !== 'card'}
              data-testid="input-cardholder-name"
            />
          </div>

          <div>
            <Label htmlFor="qb-card-number">Card Number</Label>
            <Input
              id="qb-card-number"
              value={cardData.cardNumber}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                setCardData({ ...cardData, cardNumber: value });
              }}
              placeholder="4111 1111 1111 1111"
              maxLength={19}
              required={paymentMethod === 'card'}
              disabled={paymentMethod !== 'card'}
              data-testid="input-card-number"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="qb-exp-month">Month</Label>
              <Input
                id="qb-exp-month"
                value={cardData.expMonth}
                onChange={(e) => setCardData({ ...cardData, expMonth: e.target.value })}
                placeholder="12"
                maxLength={2}
                required={paymentMethod === 'card'}
                disabled={paymentMethod !== 'card'}
                data-testid="input-exp-month"
              />
            </div>
            <div>
              <Label htmlFor="qb-exp-year">Year</Label>
              <Input
                id="qb-exp-year"
                value={cardData.expYear}
                onChange={(e) => setCardData({ ...cardData, expYear: e.target.value })}
                placeholder="2025"
                maxLength={4}
                required={paymentMethod === 'card'}
                disabled={paymentMethod !== 'card'}
                data-testid="input-exp-year"
              />
            </div>
            <div>
              <Label htmlFor="qb-cvc">CVC</Label>
              <Input
                id="qb-cvc"
                value={cardData.cvc}
                onChange={(e) => setCardData({ ...cardData, cvc: e.target.value })}
                placeholder="123"
                maxLength={4}
                required={paymentMethod === 'card'}
                disabled={paymentMethod !== 'card'}
                data-testid="input-cvc"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="qb-address">Billing Address</Label>
            <Input
              id="qb-address"
              value={cardData.address}
              onChange={(e) => setCardData({ ...cardData, address: e.target.value })}
              placeholder="123 Main St"
              required={paymentMethod === 'card'}
              disabled={paymentMethod !== 'card'}
              data-testid="input-address"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-1">
              <Label htmlFor="qb-city">City</Label>
              <Input
                id="qb-city"
                value={cardData.city}
                onChange={(e) => setCardData({ ...cardData, city: e.target.value })}
                placeholder="San Francisco"
                required={paymentMethod === 'card'}
                disabled={paymentMethod !== 'card'}
                data-testid="input-city"
              />
            </div>
            <div>
              <Label htmlFor="qb-state">State</Label>
              <Input
                id="qb-state"
                value={cardData.state}
                onChange={(e) => setCardData({ ...cardData, state: e.target.value })}
                placeholder="CA"
                maxLength={2}
                required={paymentMethod === 'card'}
                disabled={paymentMethod !== 'card'}
                data-testid="input-state"
              />
            </div>
            <div>
              <Label htmlFor="qb-zip">ZIP</Label>
              <Input
                id="qb-zip"
                value={cardData.zip}
                onChange={(e) => setCardData({ ...cardData, zip: e.target.value })}
                placeholder="94102"
                maxLength={10}
                required={paymentMethod === 'card'}
                disabled={paymentMethod !== 'card'}
                data-testid="input-zip"
              />
            </div>
          </div>
      </div>

      {/* ACH Payment Fields */}
      <div className={paymentMethod === 'ach' ? 'space-y-4' : 'hidden'}>
          <div>
            <Label htmlFor="qb-account-holder-name">Account Holder Name</Label>
            <Input
              id="qb-account-holder-name"
              value={achData.accountHolderName}
              onChange={(e) => setAchData({ ...achData, accountHolderName: e.target.value })}
              placeholder="John Doe"
              required={paymentMethod === 'ach'}
              disabled={paymentMethod !== 'ach'}
              data-testid="input-account-holder-name"
            />
          </div>

          <div>
            <Label htmlFor="qb-account-number">Bank Account Number</Label>
            <Input
              id="qb-account-number"
              value={achData.accountNumber}
              onChange={(e) => setAchData({ ...achData, accountNumber: e.target.value.replace(/\D/g, '') })}
              placeholder="1234567890"
              required={paymentMethod === 'ach'}
              disabled={paymentMethod !== 'ach'}
              data-testid="input-account-number"
            />
          </div>

          <div>
            <Label htmlFor="qb-routing-number">Routing Number</Label>
            <Input
              id="qb-routing-number"
              value={achData.routingNumber}
              onChange={(e) => setAchData({ ...achData, routingNumber: e.target.value.replace(/\D/g, '') })}
              placeholder="021000021"
              maxLength={9}
              required={paymentMethod === 'ach'}
              disabled={paymentMethod !== 'ach'}
              data-testid="input-routing-number"
            />
          </div>

          <div>
            <Label htmlFor="qb-account-type">Account Type</Label>
            <Select value={achData.accountType} onValueChange={(value) => setAchData({ ...achData, accountType: value })} disabled={paymentMethod !== 'ach'}>
              <SelectTrigger id="qb-account-type" data-testid="select-account-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PERSONAL_CHECKING">Personal Checking</SelectItem>
                <SelectItem value="PERSONAL_SAVINGS">Personal Savings</SelectItem>
                <SelectItem value="BUSINESS_CHECKING">Business Checking</SelectItem>
                <SelectItem value="BUSINESS_SAVINGS">Business Savings</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="qb-phone">Phone Number</Label>
            <Input
              id="qb-phone"
              value={achData.phone}
              onChange={(e) => setAchData({ ...achData, phone: e.target.value })}
              placeholder="555-123-4567"
              required={paymentMethod === 'ach'}
              disabled={paymentMethod !== 'ach'}
              data-testid="input-phone"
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
  const [stripePromise, setStripePromise] = useState<Promise<any> | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [achPending, setAchPending] = useState(false); // Track if payment is ACH (pending settlement)
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadPDF = async () => {
    if (!token) return;
    setIsDownloading(true);
    try {
      const response = await fetch(`/api/quotes/payment/${token}/pdf`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quote-receipt.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Error downloading PDF:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  // Read processor query parameter from window.location.search (wouter's location doesn't include query params)
  const searchParams = new URLSearchParams(window.location.search);
  const processor = searchParams.get('processor') || 'stripe'; // Default to stripe for backward compatibility

  // Fetch Stripe public key only if using Stripe
  useEffect(() => {
    if (processor === 'stripe') {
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
  }, [processor]);

  // Fetch quote by payment token
  const { data, isLoading, error } = useQuery<PaymentPageData>({
    queryKey: [`/api/pay-quote/${token}`],
    retry: false,
  });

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
              {quote.paidAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Paid On:</span>
                  <span className="font-medium">{new Date(quote.paidAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
            
            <Button
              onClick={handleDownloadPDF}
              className="w-full"
              size="lg"
              disabled={isDownloading}
              data-testid="button-download-pdf"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download Quote PDF
                </>
              )}
            </Button>
          </CardContent>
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
            <CardTitle className="text-center text-2xl">
              {achPending ? 'Payment Initiated!' : 'Payment Successful!'}
            </CardTitle>
            <CardDescription className="text-center text-base mt-2">
              {achPending 
                ? 'Your ACH payment has been initiated. Funds will be transferred in 2-5 business days. You will receive a confirmation once the payment has been processed.' 
                : 'Thank you for your payment. Your quote has been marked as paid.'}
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
            
            <Button
              onClick={handleDownloadPDF}
              className="w-full"
              size="lg"
              disabled={isDownloading}
              data-testid="button-download-pdf"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download Quote PDF
                </>
              )}
            </Button>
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
              onSuccess={(isAch) => {
                setPaymentSuccess(true);
                setAchPending(isAch || false);
              }}
            />
          ) : processor === 'paypal' ? (
            <PayPalCheckoutForm
              token={token!}
              total={quote.total}
              quoteId={quote.id}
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
