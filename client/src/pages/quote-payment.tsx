import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

function PaymentForm({ quoteToken, totalAmount }: { quoteToken: string; totalAmount: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success?token=${quoteToken}`,
        },
      });

      if (error) {
        toast({
          title: "Payment failed",
          description: error.message,
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Payment error",
        description: err.message || "An error occurred during payment",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-900">
        <div className="flex items-center gap-2 text-sm text-blue-900 dark:text-blue-100">
          <AlertCircle className="h-4 w-4" />
          <span>Secure payment powered by Stripe</span>
        </div>
      </div>

      <PaymentElement />

      <Button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full h-12 text-lg"
        data-testid="button-pay-now"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Processing Payment...
          </>
        ) : (
          `Pay $${totalAmount.toFixed(2)}`
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Your payment information is encrypted and secure. We never store your card details.
      </p>
    </form>
  );
}

export default function QuotePaymentPage() {
  const [, params] = useRoute("/pay/:token");
  const token = params?.token;
  const { toast } = useToast();
  const [stripePromise, setStripePromise] = useState<any>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  // Fetch quote by token
  const { data: quoteData, isLoading: quoteLoading } = useQuery({
    queryKey: ["/api/quotes/public", token],
    enabled: !!token,
  });

  const quote = (quoteData as any)?.quote;

  // Fetch Stripe public key
  const { data: stripeKeyData } = useQuery({
    queryKey: ["/api/stripe/public-key"],
  });

  // Load Stripe when key is available
  useEffect(() => {
    const loadStripeInstance = async () => {
      if ((stripeKeyData as any)?.publicKey && !stripePromise) {
        const stripe = await loadStripe((stripeKeyData as any).publicKey);
        setStripePromise(stripe);
      }
    };
    loadStripeInstance();
  }, [stripeKeyData, stripePromise]);

  // Create payment intent
  const createPaymentIntentMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/quotes/${token}/create-payment-intent`);
      return response.json();
    },
    onSuccess: (data: any) => {
      if (data.clientSecret) {
        setClientSecret(data.clientSecret);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error creating payment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Auto-create payment intent when quote loads
  if (quote && !clientSecret && !createPaymentIntentMutation.isPending) {
    createPaymentIntentMutation.mutate();
  }

  if (quoteLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="p-12 text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading quote details...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="p-12 text-center">
            <AlertCircle className="h-16 w-16 mx-auto mb-4 text-destructive" />
            <h2 className="text-2xl font-bold mb-2">Quote Not Found</h2>
            <p className="text-muted-foreground">
              The quote you're looking for doesn't exist or the link has expired.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (quote.status === "approved") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="p-12 text-center">
            <CheckCircle2 className="h-16 w-16 mx-auto mb-4 text-green-600" />
            <h2 className="text-2xl font-bold mb-2">Quote Already Paid</h2>
            <p className="text-muted-foreground">
              This quote has already been approved and paid.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalAmount = parseFloat(quote.totalWithFees || quote.total || "0");

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2">Secure Payment</h1>
          <p className="text-muted-foreground">Review and pay for your quote</p>
        </div>

        {/* Quote Details */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl">{quote.title}</CardTitle>
                <CardDescription className="mt-2">
                  Quote #{quote.number}
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-sm">
                {quote.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Client Info */}
            <div>
              <h3 className="font-semibold mb-2">Bill To:</h3>
              <p className="text-sm text-muted-foreground">
                {quote.client.name}
                {quote.client.company && ` - ${quote.client.company}`}
                <br />
                {quote.client.email}
                {quote.client.phone && (
                  <>
                    <br />
                    {quote.client.phone}
                  </>
                )}
              </p>
            </div>

            <Separator />

            {/* Pricing Breakdown */}
            <div>
              <h3 className="font-semibold mb-4">Payment Breakdown</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Quote Amount:</span>
                  <span className="font-medium">${parseFloat(quote.total || "0").toFixed(2)}</span>
                </div>
                {parseFloat(quote.processingFeePercentage || "0") > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Processing Fee ({quote.processingFeePercentage}%):
                    </span>
                    <span className="font-medium">
                      ${parseFloat(quote.processingFeeAmount || "0").toFixed(2)}
                    </span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total Amount Due:</span>
                  <span className="text-primary">${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Form */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Information</CardTitle>
            <CardDescription>Enter your payment details to complete this transaction</CardDescription>
          </CardHeader>
          <CardContent>
            {stripePromise && clientSecret ? (
              <Elements stripe={stripePromise} options={{ clientSecret }}>
                <PaymentForm quoteToken={token || ""} totalAmount={totalAmount} />
              </Elements>
            ) : (
              <div className="text-center py-8">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
                <p className="text-muted-foreground">Preparing secure payment...</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
