import { useQuery } from "@tanstack/react-query";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuoteWithDetails } from "@shared/schema";

interface QuotePreviewProps {
  quote?: QuoteWithDetails;
}

export default function QuotePreview({ quote }: QuotePreviewProps) {
  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const company = (companyData as any)?.company;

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

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex justify-end space-x-2 no-print">
        <Button variant="outline" data-testid="button-download-pdf">
          <Download className="mr-2 h-4 w-4" />
          Download PDF
        </Button>
        <Button variant="outline" data-testid="button-share-quote">
          <Share2 className="mr-2 h-4 w-4" />
          Share Quote
        </Button>
      </div>

      {/* Quote Preview */}
      <div className="bg-white text-black p-8 rounded-lg shadow-lg print:shadow-none" data-testid="quote-preview">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="preview-company-name">
            {company?.name || "Your Company Name"}
          </h1>
          <div className="text-gray-600 text-sm mt-2" data-testid="preview-company-address">
            {company?.address && (
              <div className="whitespace-pre-line">{company.address}</div>
            )}
            {company?.email && <div>Email: {company.email}</div>}
            {company?.phone && <div>Phone: {company.phone}</div>}
          </div>
        </div>

        {/* Quote Information */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h2 className="text-xl font-bold mb-4" data-testid="preview-quote-title">QUOTE</h2>
            <div className="space-y-2">
              <div>
                <span className="font-medium">Quote #:</span>
                <span className="ml-2" data-testid="preview-quote-number">{quote.number}</span>
              </div>
              <div>
                <span className="font-medium">Date:</span>
                <span className="ml-2" data-testid="preview-quote-date">
                  {new Date(quote.createdAt!).toLocaleDateString()}
                </span>
              </div>
              {quote.validUntil && (
                <div>
                  <span className="font-medium">Valid Until:</span>
                  <span className="ml-2" data-testid="preview-valid-until">
                    {new Date(quote.validUntil).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="font-bold mb-4">Bill To:</h3>
            <div className="text-gray-700" data-testid="preview-client-info">
              <div className="font-medium">{quote.client.name}</div>
              {quote.client.email && <div>{quote.client.email}</div>}
              {quote.client.phone && <div>{quote.client.phone}</div>}
              {quote.client.address && (
                <div className="whitespace-pre-line mt-2">{quote.client.address}</div>
              )}
            </div>
          </div>
        </div>

        {/* Project Title and Description */}
        <div className="mb-8">
          <h3 className="text-lg font-bold" data-testid="preview-project-title">{quote.title}</h3>
          {quote.description && (
            <p className="text-gray-700 mt-2" data-testid="preview-project-description">
              {quote.description}
            </p>
          )}
        </div>

        {/* Line Items */}
        <div className="mb-8">
          <h4 className="font-bold mb-4">Project Details:</h4>
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 p-3 text-left">Description</th>
                <th className="border border-gray-300 p-3 text-center w-20">Qty</th>
                <th className="border border-gray-300 p-3 text-center w-24">Unit</th>
                <th className="border border-gray-300 p-3 text-right w-32">Unit Price</th>
                <th className="border border-gray-300 p-3 text-right w-20">Calculation</th>
                <th className="border border-gray-300 p-3 text-right w-32">Total</th>
              </tr>
            </thead>
            <tbody>
              {quote.lineItems.map((item, index) => (
                <tr key={index} data-testid={`preview-line-item-${index}`}>
                  <td className="border border-gray-300 p-3">
                    <div className="font-medium">{item.description}</div>
                    {item.details && (
                      <div className="text-sm text-gray-600 mt-1">{item.details}</div>
                    )}
                  </td>
                  <td className="border border-gray-300 p-3 text-center">
                    {parseFloat(item.quantity).toLocaleString()}
                  </td>
                  <td className="border border-gray-300 p-3 text-center">
                    {item.unit}
                  </td>
                  <td className="border border-gray-300 p-3 text-right">
                    ${parseFloat(item.unitPrice).toFixed(2)}
                  </td>
                  <td className="border border-gray-300 p-3 text-center text-xs text-gray-500">
                    {parseFloat(item.quantity)} × ${parseFloat(item.unitPrice).toFixed(2)}
                  </td>
                  <td className="border border-gray-300 p-3 text-right font-medium">
                    ${parseFloat(item.total).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detailed Cost Breakdown */}
        <div className="mb-8">
          <h4 className="font-bold mb-4">Cost Breakdown:</h4>
          <div className="bg-gray-50 p-6 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Item Categories Breakdown */}
              <div>
                <h5 className="font-semibold mb-3 text-gray-700">Items by Category:</h5>
                <div className="space-y-2 text-sm">
                  {(() => {
                    const categoryTotals: Record<string, number> = {};
                    quote.lineItems.forEach(item => {
                      // We don't have category in the schema, so we'll group by item type
                      const category = item.description.toLowerCase().includes('labor') ? 'Labor' :
                                     item.description.toLowerCase().includes('material') ? 'Materials' :
                                     item.description.toLowerCase().includes('equipment') ? 'Equipment' : 'Services';
                      categoryTotals[category] = (categoryTotals[category] || 0) + parseFloat(item.total);
                    });
                    
                    return Object.entries(categoryTotals).map(([category, amount]) => (
                      <div key={category} className="flex justify-between">
                        <span className="text-gray-600">{category}:</span>
                        <span className="font-medium">${amount.toFixed(2)}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Pricing Summary */}
              <div>
                <h5 className="font-semibold mb-3 text-gray-700">Pricing Summary:</h5>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Items ({quote.lineItems.length}):</span>
                    <span className="font-medium">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Average per Item:</span>
                    <span className="font-medium">${(subtotal / Math.max(quote.lineItems.length, 1)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Quantity:</span>
                    <span className="font-medium">
                      {quote.lineItems.reduce((sum, item) => sum + parseFloat(item.quantity), 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Financial Totals */}
        <div className="flex justify-end mb-8">
          <div className="w-80">
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <h5 className="font-semibold mb-4 text-gray-700">Financial Summary:</h5>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Subtotal (Before Adjustments):</span>
                  <span data-testid="preview-subtotal" className="font-medium">${subtotal.toFixed(2)}</span>
                </div>
                
                {/* Show discount if applicable */}
                {(() => {
                  // Calculate if there's any discount by comparing line item totals
                  const lineItemsTotal = quote.lineItems.reduce((sum, item) => 
                    sum + (parseFloat(item.quantity) * parseFloat(item.unitPrice)), 0);
                  const discount = lineItemsTotal - subtotal;
                  
                  if (discount > 0.01) {
                    return (
                      <div className="flex justify-between text-green-600">
                        <span>Discount Applied:</span>
                        <span>-${discount.toFixed(2)}</span>
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between">
                    <span>Subtotal (After Discounts):</span>
                    <span className="font-medium">${subtotal.toFixed(2)}</span>
                  </div>
                </div>

                {taxAmount > 0 && (
                  <>
                    <div className="flex justify-between">
                      <span>Tax Rate:</span>
                      <span className="text-sm text-gray-500">
                        {((taxAmount / subtotal) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax Amount:</span>
                      <span data-testid="preview-tax" className="font-medium">${taxAmount.toFixed(2)}</span>
                    </div>
                  </>
                )}

                <div className="border-t border-gray-300 pt-4">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total Amount:</span>
                    <span data-testid="preview-total" className="text-blue-600">${total.toFixed(2)}</span>
                  </div>
                </div>

                {/* Payment transparency note */}
                <div className="mt-4 p-3 bg-blue-50 rounded-md">
                  <p className="text-xs text-blue-700">
                    <strong>Transparency Note:</strong> This quote includes all costs with no hidden fees. 
                    All line items, quantities, and rates are itemized above for your review.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Terms and Notes */}
        {(quote.terms || quote.notes) && (
          <div className="space-y-4">
            {quote.terms && (
              <div>
                <h4 className="font-bold mb-2">Terms & Conditions:</h4>
                <div className="text-sm text-gray-700 whitespace-pre-line" data-testid="preview-terms">
                  {quote.terms}
                </div>
              </div>
            )}
            {quote.notes && (
              <div>
                <h4 className="font-bold mb-2">Additional Notes:</h4>
                <div className="text-sm text-gray-700 whitespace-pre-line" data-testid="preview-notes">
                  {quote.notes}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
