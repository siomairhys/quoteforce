
import { useQuery } from "@tanstack/react-query";
import { Download, Share2, Mail, Phone, MapPin, Calendar, Hash } from "lucide-react";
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
        <Button variant="outline" size="sm" data-testid="button-download-pdf">
          <Download className="mr-2 h-4 w-4" />
          Download PDF
        </Button>
        <Button variant="outline" size="sm" data-testid="button-share-quote">
          <Share2 className="mr-2 h-4 w-4" />
          Share Quote
        </Button>
      </div>

      {/* Quote Preview */}
      <div className="bg-white text-black shadow-xl rounded-lg overflow-hidden print:shadow-none" data-testid="quote-preview">
        {/* Header with Company Branding */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h1 className="text-3xl font-bold mb-2" data-testid="preview-company-name">
                {company?.name || "Your Company Name"}
              </h1>
              <div className="space-y-1 text-blue-100" data-testid="preview-company-address">
                {company?.address && (
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-2" />
                    <span>{company.address}</span>
                  </div>
                )}
                {company?.email && (
                  <div className="flex items-center">
                    <Mail className="h-4 w-4 mr-2" />
                    <span>{company.email}</span>
                  </div>
                )}
                {company?.phone && (
                  <div className="flex items-center">
                    <Phone className="h-4 w-4 mr-2" />
                    <span>{company.phone}</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="text-right">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <h2 className="text-2xl font-bold mb-2" data-testid="preview-quote-title">QUOTATION</h2>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-end">
                    <Hash className="h-4 w-4 mr-1" />
                    <span data-testid="preview-quote-number">{quote.number}</span>
                  </div>
                  <div className="flex items-center justify-end">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span data-testid="preview-quote-date">
                      {new Date(quote.createdAt!).toLocaleDateString()}
                    </span>
                  </div>
                  {quote.validUntil && (
                    <div className="text-xs text-blue-200">
                      Valid until: <span data-testid="preview-valid-until">
                        {new Date(quote.validUntil).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-8">
          {/* Bill To Section */}
          <div className="mb-8">
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <div className="w-2 h-6 bg-blue-600 rounded mr-3"></div>
                Bill To
              </h3>
              <div className="text-gray-700" data-testid="preview-client-info">
                <div className="font-semibold text-lg text-gray-900 mb-2">{quote.client.name}</div>
                {quote.client.email && (
                  <div className="flex items-center mb-1">
                    <Mail className="h-4 w-4 mr-2 text-gray-500" />
                    <span>{quote.client.email}</span>
                  </div>
                )}
                {quote.client.phone && (
                  <div className="flex items-center mb-1">
                    <Phone className="h-4 w-4 mr-2 text-gray-500" />
                    <span>{quote.client.phone}</span>
                  </div>
                )}
                {quote.client.address && (
                  <div className="flex items-start mt-3">
                    <MapPin className="h-4 w-4 mr-2 mt-1 text-gray-500" />
                    <div className="whitespace-pre-line">{quote.client.address}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Project Title and Description */}
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-3" data-testid="preview-project-title">
              {quote.title}
            </h3>
            {quote.description && (
              <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded-r-lg">
                <p className="text-gray-700 leading-relaxed" data-testid="preview-project-description">
                  {quote.description}
                </p>
              </div>
            )}
          </div>

          {/* Line Items */}
          <div className="mb-8">
            <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <div className="w-2 h-6 bg-blue-600 rounded mr-3"></div>
              Project Details
            </h4>
            <div className="overflow-hidden rounded-lg border border-gray-200">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-800 text-white">
                    <th className="p-4 text-left font-semibold">Description</th>
                    <th className="p-4 text-center font-semibold w-20">Qty</th>
                    <th className="p-4 text-center font-semibold w-24">Unit</th>
                    <th className="p-4 text-right font-semibold w-32">Unit Price</th>
                    <th className="p-4 text-right font-semibold w-32">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.lineItems.map((item, index) => (
                    <tr key={index} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-gray-200`} data-testid={`preview-line-item-${index}`}>
                      <td className="p-4">
                        <div className="font-medium text-gray-900">{item.description}</div>
                        {item.details && (
                          <div className="text-sm text-gray-600 mt-1">{item.details}</div>
                        )}
                      </td>
                      <td className="p-4 text-center font-medium">
                        {parseFloat(item.quantity).toLocaleString()}
                      </td>
                      <td className="p-4 text-center text-gray-600">
                        {item.unit}
                      </td>
                      <td className="p-4 text-right font-medium">
                        ${parseFloat(item.unitPrice).toFixed(2)}
                      </td>
                      <td className="p-4 text-right font-bold text-gray-900">
                        ${parseFloat(item.total).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="flex justify-end mb-8">
            <div className="w-80">
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-gray-700">
                    <span className="font-medium">Subtotal:</span>
                    <span className="font-semibold" data-testid="preview-subtotal">${subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span className="font-medium">Discount ({discountPercent}%):</span>
                      <span className="font-semibold" data-testid="preview-discount">-${discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-gray-700">
                      <span className="font-medium">After Discount:</span>
                      <span className="font-semibold" data-testid="preview-after-discount">${(subtotal - discountAmount).toFixed(2)}</span>
                    </div>
                  )}
                  {taxAmount > 0 && (
                    <div className="flex justify-between text-gray-700">
                      <span className="font-medium">Tax:</span>
                      <span className="font-semibold" data-testid="preview-tax">${taxAmount.toFixed(2)}</span>
                    </div>
                  )}
                  {shippingCost > 0 && (
                    <div className="flex justify-between text-gray-700">
                      <span className="font-medium">Shipping/Delivery:</span>
                      <span className="font-semibold" data-testid="preview-shipping">${shippingCost.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="border-t-2 border-gray-300 pt-3 mt-3">
                    <div className="flex justify-between text-xl font-bold text-gray-900">
                      <span>Total:</span>
                      <span className="text-blue-600" data-testid="preview-total">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Terms and Notes */}
          {(quote.terms || quote.notes) && (
            <div className="space-y-6">
              {quote.terms && (
                <div className="bg-amber-50 border-l-4 border-amber-400 p-6 rounded-r-lg">
                  <h4 className="font-bold text-amber-800 mb-3 flex items-center">
                    <div className="w-2 h-6 bg-amber-400 rounded mr-3"></div>
                    Terms & Conditions
                  </h4>
                  <div className="text-amber-700 whitespace-pre-line leading-relaxed" data-testid="preview-terms">
                    {quote.terms}
                  </div>
                </div>
              )}
              {quote.notes && (
                <div className="bg-green-50 border-l-4 border-green-400 p-6 rounded-r-lg">
                  <h4 className="font-bold text-green-800 mb-3 flex items-center">
                    <div className="w-2 h-6 bg-green-400 rounded mr-3"></div>
                    Additional Notes
                  </h4>
                  <div className="text-green-700 whitespace-pre-line leading-relaxed" data-testid="preview-notes">
                    {quote.notes}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-800 text-white p-6 text-center">
          <p className="text-sm text-gray-300">
            Thank you for considering our services. We look forward to working with you.
          </p>
        </div>
      </div>
    </div>
  );
}
