
import { Download, Share2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuoteWithDetails } from "@shared/schema";

interface QuotePreviewProps {
  quote?: QuoteWithDetails;
}

export default function QuotePreview({ quote }: QuotePreviewProps) {

  if (!quote) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No quote data available for preview.
      </div>
    );
  }

  const subtotal = parseFloat(quote.subtotal || "0");
  const taxAmount = parseFloat(quote.taxAmount || "0");
  const total = parseFloat(quote.total || "0");
  const discountPercent = parseFloat(quote.discountPercent || "0");
  const discountAmount = parseFloat(quote.discountAmount || "0");
  const shippingCost = parseFloat(quote.shippingCost || "0");
  const taxRate = parseFloat(quote.taxRate || "0");

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/quotes/${quote.id}/pdf`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      const isProposal = quote.status === "proposal";
      const filename = isProposal 
        ? `Proposal-${quote.projectTitle || quote.title || quote.number}.pdf`
        : `Quote-${quote.number}.pdf`;
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert('Failed to download PDF. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex justify-end space-x-2 no-print">
        <Button 
          variant="outline" 
          size="sm" 
          data-testid="button-download-pdf"
          onClick={handleDownloadPDF}
        >
          <Download className="mr-2 h-4 w-4" />
          Download PDF
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          data-testid="button-share-quote"
          onClick={() => {
            const url = window.location.href;
            navigator.clipboard.writeText(url).then(() => {
              alert('Quote link copied to clipboard!');
            }).catch(() => {
              alert('Failed to copy link');
            });
          }}
        >
          <Share2 className="mr-2 h-4 w-4" />
          Share Quote
        </Button>
      </div>

      {/* Quote Document */}
      <div className="bg-white text-black max-w-4xl mx-auto p-12 shadow-lg print:shadow-none" data-testid="quote-preview">
        {/* Header Section */}
        <div className="flex justify-between items-start mb-12">
          {/* Company Info (FROM) */}
          <div>
            <h1 className="text-lg font-medium mb-1" data-testid="preview-company-name">
              {quote.companyName || "Your Company Inc."}
            </h1>
            <div className="text-sm text-gray-600 space-y-0.5" data-testid="preview-company-address">
              {quote.companyAddress ? (
                <div>{quote.companyAddress}</div>
              ) : (
                <div className="text-gray-400">1234 Business Street, City, ST 12345</div>
              )}
            </div>
            {quote.companyPhone && (
              <div className="text-sm text-gray-600 mt-1">{quote.companyPhone}</div>
            )}
            {quote.companyEmail && (
              <div className="text-sm text-gray-600">{quote.companyEmail}</div>
            )}
          </div>

          {/* Upload Logo Button */}
          <div className="border-2 border-dashed border-gray-300 rounded px-6 py-3">
            <Button variant="ghost" size="sm" className="text-gray-500">
              <Upload className="mr-2 h-4 w-4" />
              Upload Logo
            </Button>
          </div>
        </div>

        {/* Quote Title and Info */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h2 className="text-4xl font-bold mb-6">QUOTE</h2>
            
            {/* Bill To */}
            <div className="mb-6">
              <h3 className="text-sm font-medium mb-2">Bill To</h3>
              <div className="text-sm" data-testid="preview-client-info">
                <div className="font-medium">{quote.client.name}</div>
                {quote.client.address && (
                  <div className="text-gray-600 whitespace-pre-line">{quote.client.address}</div>
                )}
              </div>
            </div>
          </div>

          {/* Quote Details */}
          <div className="text-right text-sm">
            <div className="space-y-1">
              <div className="flex justify-between w-48">
                <span className="font-medium">Quote #</span>
                <span data-testid="preview-quote-number">{quote.number || "0000236"}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Quote date</span>
                <span data-testid="preview-quote-date">
                  {new Date(quote.createdAt!).toLocaleDateString('en-US', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Due date</span>
                <span data-testid="preview-valid-until">
                  {quote.validUntil ? 
                    new Date(quote.validUntil).toLocaleDateString('en-US', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    }) :
                    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })
                  }
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Project Title */}
        {quote.title && (
          <div className="mb-8">
            <h3 className="text-lg font-medium" data-testid="preview-project-title">
              {quote.title}
            </h3>
          </div>
        )}

        {/* Line Items Table */}
        <div className="mb-8">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-3 text-sm font-medium w-12">QTY</th>
                <th className="text-left py-3 text-sm font-medium">Description</th>
                <th className="text-right py-3 text-sm font-medium w-24">Unit Price</th>
                <th className="text-right py-3 text-sm font-medium w-24">Amount</th>
              </tr>
            </thead>
            <tbody>
              {quote.lineItems.map((item, index) => (
                <tr key={index} className="border-b border-gray-100" data-testid={`preview-line-item-${index}`}>
                  <td className="py-3 text-sm">
                    {parseFloat(item.quantity).toFixed(2)}
                  </td>
                  <td className="py-3 text-sm">
                    <div>{item.description}</div>
                    {item.details && (
                      <div className="text-xs text-gray-500 mt-1">{item.details}</div>
                    )}
                  </td>
                  <td className="py-3 text-sm text-right">
                    {parseFloat(item.unitPrice).toFixed(2)}
                  </td>
                  <td className="py-3 text-sm text-right font-medium">
                    {parseFloat(item.total).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Section */}
        <div className="flex justify-end mb-12">
          <div className="w-64">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span data-testid="preview-subtotal">${subtotal.toFixed(2)}</span>
              </div>
              
              {discountAmount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Discount ({discountPercent.toFixed(1)}%)</span>
                  <span data-testid="preview-discount">-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              
              {taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>Sales Tax ({taxRate.toFixed(1)}%)</span>
                  <span data-testid="preview-tax">${taxAmount.toFixed(2)}</span>
                </div>
              )}
              
              {shippingCost > 0 && (
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span data-testid="preview-shipping">${shippingCost.toFixed(2)}</span>
                </div>
              )}
              
              <div className="border-t border-gray-300 pt-2 mt-2">
                <div className="flex justify-between font-bold">
                  <span>Total (USD)</span>
                  <span data-testid="preview-total">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Terms and Conditions */}
        <div className="mb-12">
          <h3 className="text-sm font-medium mb-2">Terms and Conditions</h3>
          <div className="text-sm text-gray-600 space-y-1">
            {quote.terms ? (
              <div className="whitespace-pre-line" data-testid="preview-terms">
                {quote.terms}
              </div>
            ) : (
              <>
                <div>Payment is due in 14 days</div>
                <div>Please make checks payable to {quote.companyName || "Your Company"}</div>
              </>
            )}
          </div>
        </div>

        {/* Additional Notes */}
        {quote.notes && (
          <div className="mb-12">
            <h3 className="text-sm font-medium mb-2">Additional Notes</h3>
            <div className="text-sm text-gray-600 whitespace-pre-line" data-testid="preview-notes">
              {quote.notes}
            </div>
          </div>
        )}

        {/* Signature Line */}
        <div className="flex justify-end mt-16">
          <div className="w-64">
            <div className="border-b border-gray-400 mb-2"></div>
            <div className="text-center text-sm text-gray-600">Customer Signature</div>
          </div>
        </div>
      </div>
    </div>
  );
}
