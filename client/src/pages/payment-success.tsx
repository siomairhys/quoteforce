import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function PaymentSuccessPage() {
  const [, setLocation] = useLocation();
  const [error, setError] = useState<string | null>(null);
  
  // Extract params from URL
  const params = new URLSearchParams(window.location.search);
  const paymentIntent = params.get("payment_intent");
  const token = params.get("token");

  // Mutation to verify payment and approve quote
  const verifyPayment = useMutation({
    mutationFn: async () => {
      if (!token || !paymentIntent) {
        throw new Error("Missing payment information");
      }

      const response = await apiRequest("POST", `/api/quotes/${token}/payment-success`, {
        paymentIntentId: paymentIntent,
      });

      return response;
    },
    onError: (error: any) => {
      setError(error.message || "Payment verification failed");
    },
  });

  // Auto-verify payment on mount
  useEffect(() => {
    if (paymentIntent && token && !verifyPayment.isPending && !verifyPayment.isSuccess && !verifyPayment.isError) {
      verifyPayment.mutate();
    }
  }, [paymentIntent, token]);

  if (!token || !paymentIntent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-500" />
              <CardTitle>Invalid Payment Link</CardTitle>
            </div>
            <CardDescription>
              This payment link is invalid or expired.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (verifyPayment.isPending) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
              <CardTitle>Verifying Payment</CardTitle>
            </div>
            <CardDescription>
              Please wait while we verify your payment...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (error || verifyPayment.isError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-500" />
              <CardTitle>Payment Verification Failed</CardTitle>
            </div>
            <CardDescription>
              {error || "We couldn't verify your payment. Please contact support."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => setLocation(`/pay/${token}`)}
              variant="outline"
              className="w-full"
              data-testid="button-retry-payment"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (verifyPayment.isSuccess) {
    const quote = (verifyPayment.data as any)?.quote;
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-500" />
              <CardTitle>Payment Successful!</CardTitle>
            </div>
            <CardDescription>
              Your payment has been processed successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {quote && (
              <div className="bg-white p-4 rounded-lg border space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Quote Number:</span>
                  <span className="font-medium" data-testid="text-quote-number">{quote.number}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Quote Title:</span>
                  <span className="font-medium" data-testid="text-quote-title">{quote.title}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Amount Paid:</span>
                  <span className="font-medium text-green-600" data-testid="text-amount-paid">
                    ${parseFloat(quote.totalWithFees || quote.total || "0").toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status:</span>
                  <span className="font-medium text-green-600" data-testid="status-quote">Approved</span>
                </div>
              </div>
            )}
            
            <div className="pt-4 text-center">
              <p className="text-sm text-muted-foreground mb-4">
                You will receive a confirmation email shortly.
              </p>
              <Button 
                onClick={() => window.close()}
                className="w-full"
                data-testid="button-close"
              >
                Close
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
