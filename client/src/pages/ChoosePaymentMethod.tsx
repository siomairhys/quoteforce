import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CreditCard, Building2, CheckCircle2, AlertCircle, Wallet, Download } from "lucide-react";

interface PaymentProcessorSettings {
  stripe_enabled: boolean;
  quickbooks_enabled: boolean;
  paypal_enabled: boolean;
  alreadyPaid?: boolean;
  paidAt?: string;
  quote?: {
    id: string;
    number: string;
    title: string;
    total: string;
    client: {
      name: string;
      email?: string;
      company?: string;
    };
  };
}

export default function ChoosePaymentMethod() {
  const { token } = useParams();
  const [, navigate] = useLocation();
  const [isDownloading, setIsDownloading] = useState(false);

  // Fetch which processors are enabled for this quote
  const { data, isLoading, error } = useQuery<PaymentProcessorSettings>({
    queryKey: [`/api/payment-settings/enabled/${token}`],
    retry: false,
  });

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
        a.download = `quote-${data?.quote?.number || 'receipt'}.pdf`;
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

  if (error || !data) {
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
              This payment link is invalid or has expired.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Show already paid success page with PDF download
  if (data.alreadyPaid && data.quote) {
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
                <span className="font-medium">{data.quote.title}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount Paid:</span>
                <span className="font-medium">${parseFloat(data.quote.total).toFixed(2)}</span>
              </div>
              {data.paidAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Paid On:</span>
                  <span className="font-medium">{new Date(data.paidAt).toLocaleDateString()}</span>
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

  const { stripe_enabled, quickbooks_enabled, paypal_enabled } = data;
  
  const processorCount = (stripe_enabled ? 1 : 0) + (quickbooks_enabled ? 1 : 0) + (paypal_enabled ? 1 : 0);

  // If no processors enabled, show error
  if (processorCount === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-yellow-100 p-3">
                <AlertCircle className="h-8 w-8 text-yellow-600" />
              </div>
            </div>
            <CardTitle className="text-center">Payment Not Available</CardTitle>
            <CardDescription className="text-center">
              No payment methods are currently enabled. Please contact support.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // If only one processor enabled, redirect directly to it
  if (processorCount === 1) {
    const processor = stripe_enabled ? "stripe" : quickbooks_enabled ? "quickbooks" : "paypal";
    navigate(`/pay-quote/${token}?processor=${processor}`);
    return null;
  }

  // Multiple processors enabled - show choice
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="rounded-full bg-primary/10 p-3">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Choose Your Payment Method</CardTitle>
          <CardDescription>
            Select how you'd like to complete your payment
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stripe Option */}
          {stripe_enabled && (
            <Button
              onClick={() => navigate(`/pay-quote/${token}?processor=stripe`)}
              variant="outline"
              className="w-full h-auto p-6 flex flex-col items-start hover:border-primary hover:bg-muted transition-all"
              data-testid="button-choose-stripe"
            >
              <div className="flex items-center gap-3 w-full">
                <div className="rounded-lg bg-primary/10 p-3">
                  <CreditCard className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold text-lg">Credit or Debit Card</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Pay with Visa, Mastercard, American Express, or Discover
                  </div>
                </div>
              </div>
            </Button>
          )}

          {/* QuickBooks Option */}
          {quickbooks_enabled && (
            <Button
              onClick={() => navigate(`/pay-quote/${token}?processor=quickbooks`)}
              variant="outline"
              className="w-full h-auto p-6 flex flex-col items-start hover:border-primary hover:bg-muted transition-all"
              data-testid="button-choose-quickbooks"
            >
              <div className="flex items-center gap-3 w-full">
                <div className="rounded-lg bg-green-100 p-3">
                  <Building2 className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold text-lg">QuickBooks Payments</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Pay with credit or debit card via QuickBooks
                  </div>
                </div>
              </div>
            </Button>
          )}

          {/* PayPal Option */}
          {paypal_enabled && (
            <Button
              onClick={() => navigate(`/pay-quote/${token}?processor=paypal`)}
              variant="outline"
              className="w-full h-auto p-6 flex flex-col items-start hover:border-primary hover:bg-muted transition-all"
              data-testid="button-choose-paypal"
            >
              <div className="flex items-center gap-3 w-full">
                <div className="rounded-lg bg-blue-100 p-3">
                  <Wallet className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold text-lg">PayPal</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Pay with your PayPal account, credit card, or debit card
                  </div>
                </div>
              </div>
            </Button>
          )}

          {/* Security Note */}
          <div className="text-center pt-4 border-t">
            <p className="text-xs text-muted-foreground">
              🔒 All payments are processed securely with industry-standard encryption
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
