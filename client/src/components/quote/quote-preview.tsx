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
  const discountPercent = parseFloat((quote as any).discountPercent || "0");
  const discountAmount = parseFloat((quote as any).discountAmount || "0");
  const shippingCost = parseFloat((quote as any).shippingCost || "0");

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
                  <td className="border border-gray-300 p-3 text-right font-medium">
                    ${parseFloat(item.total).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end mb-8">
          <div className="w-64">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span data-testid="preview-subtotal">${subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-red-600">
                  <span>Discount ({discountPercent}%):</span>
                  <span data-testid="preview-discount">-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>After Discount:</span>
                <span data-testid="preview-after-discount">${(subtotal - discountAmount).toFixed(2)}</span>
              </div>
              {taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span data-testid="preview-tax">${taxAmount.toFixed(2)}</span>
                </div>
              )}
              {shippingCost > 0 && (
                <div className="flex justify-between">
                  <span>Shipping/Delivery:</span>
                  <span data-testid="preview-shipping">${shippingCost.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-gray-300 pt-2">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span data-testid="preview-total">${total.toFixed(2)}</span>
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
