
import { Download, Share2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuoteWithDetails } from "@shared/schema";
import { generateQuotePDF, downloadPDF } from "@/lib/pdf-generator";

interface QuotePreviewProps {
  quote?: QuoteWithDetails;
}

export default function QuotePreview({ quote }: QuotePreviewProps) {

  // Debug: Log provider signature fields
  console.log('[QuotePreview] Provider signature data:', {
    providerSignature: quote?.providerSignature?.substring(0, 50) + '...',
    providerSignatureName: quote?.providerSignatureName,
    providerSignatureTitle: quote?.providerSignatureTitle,
  });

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
      const pdfBlob = await generateQuotePDF(quote);
      
      const isProposal = quote.status === "proposal";
      const filename = isProposal 
        ? `Proposal-${quote.projectTitle || quote.title || quote.number}.pdf`
        : `Quote-${quote.number}.pdf`;
      
      downloadPDF(pdfBlob, filename);
    } catch (error: any) {
      console.error('Error downloading PDF:', error);
      alert(error.message || 'Failed to download PDF. Please try again.');
    }
  };

  const isProposal = quote.status === "proposal";
  const isSaved = quote.id && quote.id !== "preview";

  // Render Proposal Format
  if (isProposal) {
    return (
      <div className="space-y-6">
        {/* Action Buttons */}
        <div className="flex justify-end space-x-2 no-print">
          <Button 
            variant="outline" 
            size="sm" 
            data-testid="button-download-pdf"
            onClick={handleDownloadPDF}
            disabled={!isSaved}
            title={!isSaved ? "Please save the quote before downloading PDF" : "Download PDF"}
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
                alert('Proposal link copied to clipboard!');
              }).catch(() => {
                alert('Failed to copy link');
              });
            }}
          >
            <Share2 className="mr-2 h-4 w-4" />
            Share Proposal
          </Button>
        </div>

        {/* Proposal Document */}
        <style>{`
          @media screen {
            .pdf-page {
              width: 8.5in;
              min-height: 11in;
              max-width: 8.5in;
              margin: 0 auto 20px auto;
              padding: 40pt;
              background: white;
              box-shadow: 0 0 10px rgba(0,0,0,0.1);
              page-break-after: always;
              overflow: hidden;
              font-family: Arial, sans-serif;
              font-size: 12px;
              line-height: 1.5;
            }
            .pdf-container {
              background: #f5f5f5;
              padding: 20px;
            }
          }
          @media print {
            .pdf-page {
              width: 8.5in;
              height: 11in;
              margin: 0;
              padding: 40pt;
              box-shadow: none;
              page-break-after: always;
              font-family: Arial, sans-serif;
              font-size: 12px;
              line-height: 1.5;
            }
            .pdf-container {
              background: none;
              padding: 0;
            }
          }
        `}</style>
        <div className="pdf-container">
          <div className="pdf-page" data-testid="quote-preview" data-company-name={quote.companyName || "Company Name"}>
          {/* Header Section with Logo and Company Info */}
          <div className="flex justify-between items-start mb-4 pb-4 border-b-2 border-gray-800">
            {/* Left: Logo and Tagline */}
            <div>
              {quote.companyLogo ? (
                <div className="text-center mb-2">
                  <img 
                    src={quote.companyLogo} 
                    alt={quote.companyName || "Company Logo"} 
                    className="max-w-[200px] max-h-[100px] object-contain mb-2 mx-auto"
                  />
                  {quote.companyTagline && (
                    <div className="text-xs italic text-gray-700 mt-1">
                      "{quote.companyTagline}"
                    </div>
                  )}
                </div>
              ) : quote.companyName ? (
                <div className="text-center mb-2">
                  <h1 className="text-3xl font-bold" style={{ fontFamily: 'Arial Black, sans-serif' }} data-testid="preview-company-name">
                    {quote.companyName}
                  </h1>
                  {quote.companyTagline && (
                    <div className="text-xs italic text-gray-700 mt-1">
                      "{quote.companyTagline}"
                    </div>
                  )}
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded px-8 py-6 text-center">
                  <div className="text-sm text-gray-500">Logo/Company Name</div>
                </div>
              )}
            </div>

            {/* Right: Company Contact Info */}
            <div className="text-right text-sm space-y-0.5">
              <div>{quote.companyAddress || "1234 Business Street, City, ST 12345"}</div>
              <div>Phone: {quote.companyPhone || "(123) 456-7890"}</div>
              {quote.companyEmail && (
                <div>Email: {quote.companyEmail}</div>
              )}
            </div>
          </div>

          {/* Client & Project Details */}
          <div className="space-y-1 text-sm mb-6 border-b-2 border-gray-800 pb-4">
            <div className="flex">
              <span className="font-bold w-40">CLIENT / OWNER:</span>
              <span>
                {quote.client.company && quote.client.legalEntity 
                  ? `${quote.client.company} / ${quote.client.legalEntity}`
                  : quote.client.company || quote.client.legalEntity || quote.client.name}
              </span>
            </div>
            {quote.client.address && (
              <div className="flex">
                <span className="font-bold w-40">PROPERTY:</span>
                <span>{quote.client.address}</span>
              </div>
            )}
            <div className="flex">
              <span className="font-bold w-40">ATTENTION:</span>
              <span>
                {quote.client.name && quote.client.email 
                  ? `${quote.client.name} / ${quote.client.email}`
                  : quote.client.name || quote.client.email || "N/A"}
              </span>
            </div>
            {quote.projectTitle && (
              <div className="flex">
                <span className="font-bold w-40">PROJECT TITLE:</span>
                <span>{quote.projectTitle}</span>
              </div>
            )}
            <div className="flex">
              <span className="font-bold w-40">DATE OF ISSUE:</span>
              <span>
                {new Date(quote.createdAt!).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </span>
            </div>
          </div>

          {/* Proposal Title */}
          {quote.proposalTitle && (
            <h2 className="text-base font-bold mb-4" data-testid="preview-proposal-title">
              {quote.proposalTitle}
            </h2>
          )}

          {/* Executive Summary */}
          {quote.executiveSummary && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">Executive Summary</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.executiveSummary }} />
            </div>
          )}

          {/* Project Scope and Location */}
          {quote.scopeOverview && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">I. Project Scope and Location</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.scopeOverview }} />
            </div>
          )}

          {/* Existing Conditions (Section II) */}
          {quote.existingConditions && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">II. Evaluation of Existing Conditions and Critical Failure</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.existingConditions }} />
            </div>
          )}

          {/* Proposed Solution (Section III) */}
          {quote.proposedSolution && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">III. Proposed Solution and Approach</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.proposedSolution }} />
            </div>
          )}

          {/* Line Items (if any) */}
          {quote.lineItems && quote.lineItems.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">Scope of Work</h3>
              <div className="space-y-2">
                {quote.lineItems.map((item, index) => (
                  <div key={index} className="text-sm" data-testid={`preview-line-item-${index}`}>
                    <div className="font-medium">{item.description}</div>
                    {item.details && (
                      <div className="ml-4 mt-0.5">{item.details}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Value Proposition */}
          {quote.valueProposition && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">IV. Partnership and Strategic Value Proposition</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.valueProposition }} />
            </div>
          )}

          {/* Project Logistics */}
          {quote.projectLogistics && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">V. Project Logistics and Requirements</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.projectLogistics }} />
            </div>
          )}

          {/* Project Timeline */}
          {quote.projectTimeline && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">VI. Project Timeline and Completion</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.projectTimeline }} />
            </div>
          )}

          {/* Financial Summary */}
          <div className="mb-6">
            <h3 className="text-sm font-bold mb-2">VII. Financial Summary and Payment Terms</h3>
            <div className="text-sm space-y-3">
              <div>
                <span className="font-bold">Total Project Quote: </span>
                <span className="font-bold">${total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Payment Schedule */}
          {quote.paymentSchedule && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">Payment Schedule</h3>
              <div className="text-sm prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.paymentSchedule }} />
            </div>
          )}

          {/* Terms & Conditions */}
          {quote.terms && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">Terms & Conditions</h3>
              <div className="text-sm prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.terms }} />
            </div>
          )}

          {/* Warranty Information */}
          {quote.warrantyInfo && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">IX. Product and Workmanship Warranty</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.warrantyInfo }} />
            </div>
          )}

          {/* Additional Notes */}
          {quote.notes && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-2">Additional Notes</h3>
              <div className="text-sm prose prose-sm max-w-none" data-testid="preview-notes" dangerouslySetInnerHTML={{ __html: quote.notes }} />
            </div>
          )}

          {/* Authorized Agents / Signatures */}
          <div className="mt-12 pt-6 border-t-2 border-gray-800">
            <h3 className="text-base font-bold mb-4 text-center">AUTHORIZED AGENTS</h3>
            <div className="text-xs text-gray-700 mb-6">
              The undersigned parties, as authorized agents of their respective companies, acknowledge that they have read,
              understood, and agree to the terms and conditions of this Agreement, including this Proposal with attached
              Terms and Conditions.
            </div>

            <div className="grid grid-cols-2 gap-12 mt-8 text-xs">
              {/* Provider Section */}
              <div>
                <div className="text-center font-bold mb-4 underline">PROVIDER / CONTRACTOR</div>
                <div className="space-y-1">
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Company:</span>
                    <span>{quote.companyName || "Your Company Inc."}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Address:</span>
                    <span>{quote.companyAddress || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr] mt-3">
                    <span className="font-bold">Primary Contact:</span>
                    <span>{quote.providerSignatureName || quote.providerContact || "________________"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Office Phone:</span>
                    <span>{quote.companyPhone || "________________"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Cell Phone:</span>
                    <span>{quote.providerCellPhone || "________________"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Email:</span>
                    <span>{quote.companyEmail || "________________"}</span>
                  </div>
                  
                  <div className="mt-8 space-y-4">
                    <div>
                      <div className="font-bold mb-1">SIGNATURE:</div>
                      {quote.providerSignature ? (
                        <div className="h-16 flex items-center">
                          <img 
                            src={quote.providerSignature} 
                            alt="Provider Signature" 
                            className="max-h-14"
                          />
                        </div>
                      ) : (
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      )}
                    </div>
                    <div>
                      <div className="font-bold mb-1">Printed Name:</div>
                      {quote.providerSignatureName ? (
                        <div className="h-6 flex items-center text-sm">
                          {quote.providerSignatureName}
                        </div>
                      ) : (
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="font-bold mb-1">Title:</div>
                        {quote.providerSignatureTitle ? (
                          <div className="h-6 flex items-center text-sm">
                            {quote.providerSignatureTitle}
                          </div>
                        ) : (
                          <div className="border-b border-gray-800 w-full h-6"></div>
                        )}
                      </div>
                      <div>
                        <div className="font-bold mb-1">Date:</div>
                        {quote.providerSignatureName ? (
                          <div className="h-6 flex items-center text-sm">
                            {new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                          </div>
                        ) : (
                          <div className="border-b border-gray-800 w-full h-6"></div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Section */}
              <div>
                <div className="text-center font-bold mb-4 underline">CUSTOMER / CLIENT / OWNER</div>
                <div className="space-y-1">
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Company:</span>
                    <span>{quote.client.company || quote.client.name}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Address:</span>
                    <span>{quote.client.address || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr] mt-3">
                    <span className="font-bold">Primary Contact:</span>
                    <span>{quote.client.name || "________________"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Office Phone:</span>
                    <span>{quote.client.phone || "________________"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Cell Phone:</span>
                    <span>{quote.clientCellPhone || "________________"}</span>
                  </div>
                  <div className="grid grid-cols-[100px,1fr]">
                    <span className="font-bold">Email:</span>
                    <span>{quote.client.email || "________________"}</span>
                  </div>
                  
                  <div className="mt-8 space-y-4">
                    <div>
                      <div className="font-bold mb-1">SIGNATURE:</div>
                      <div className="border-b border-gray-800 w-full h-6"></div>
                    </div>
                    <div>
                      <div className="font-bold mb-1">Printed Name:</div>
                      <div className="border-b border-gray-800 w-full h-6"></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="font-bold mb-1">Title:</div>
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      </div>
                      <div>
                        <div className="font-bold mb-1">Date:</div>
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>

          {/* Service Agreement - separate page */}
          {quote.serviceAgreement && (
            <div className="pdf-page" data-testid="service-agreement-page">
              <h3 className="text-sm font-bold mb-4">{quote.serviceAgreementTitle || "Roofing Service Agreement: Terms and Conditions"}</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.serviceAgreement }} />
              
              {/* Signature Lines for Service Agreement */}
              <div className="grid grid-cols-2 gap-12 mt-12 text-xs">
                <div>
                  <div className="font-bold text-sm mb-4">PROVIDER <span className="font-normal italic">(Signature)</span></div>
                  <div className="space-y-3">
                    <div>
                      <div className="font-bold mb-1">SIGNATURE:</div>
                      {quote.providerSignature ? (
                        <div className="h-12 flex items-start">
                          <img 
                            src={quote.providerSignature} 
                            alt="Provider Signature" 
                            className="max-h-12 max-w-[200px] object-contain"
                          />
                        </div>
                      ) : (
                        <div className="border-b border-gray-800 w-full h-12"></div>
                      )}
                    </div>
                    <div>
                      <div className="font-bold mb-1">Printed Name:</div>
                      {quote.providerSignatureName ? (
                        <div className="h-6 flex items-center text-sm">
                          {quote.providerSignatureName}
                        </div>
                      ) : (
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="font-bold mb-1">Title:</div>
                        {quote.providerSignatureTitle ? (
                          <div className="h-6 flex items-center text-sm">
                            {quote.providerSignatureTitle}
                          </div>
                        ) : (
                          <div className="border-b border-gray-800 w-full h-6"></div>
                        )}
                      </div>
                      <div>
                        <div className="font-bold mb-1">Date:</div>
                        {quote.providerSignatureName ? (
                          <div className="h-6 flex items-center text-sm">
                            {new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                          </div>
                        ) : (
                          <div className="border-b border-gray-800 w-full h-6"></div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="font-bold text-sm mb-4">CUSTOMER <span className="font-normal italic">(Signature)</span></div>
                  <div className="space-y-3">
                    <div>
                      <div className="font-bold mb-1">SIGNATURE:</div>
                      <div className="border-b border-gray-800 w-full h-12"></div>
                    </div>
                    <div>
                      <div className="font-bold mb-1">Printed Name:</div>
                      <div className="border-b border-gray-800 w-full h-6"></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="font-bold mb-1">Title:</div>
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      </div>
                      <div>
                        <div className="font-bold mb-1">Date:</div>
                        <div className="border-b border-gray-800 w-full h-6"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* System Process - separate page */}
          {quote.systemProcess && (
            <div className="pdf-page" data-testid="system-process-page">
              <h3 className="text-sm font-bold mb-4 text-center">{quote.systemProcessTitle || "System Process"}</h3>
              <div className="text-sm leading-relaxed prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: quote.systemProcess }} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render Standard Quote Format
  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex justify-end space-x-2 no-print">
        <Button 
          variant="outline" 
          size="sm" 
          data-testid="button-download-pdf"
          onClick={handleDownloadPDF}
          disabled={!isSaved}
          title={!isSaved ? "Please save the quote before downloading PDF" : "Download PDF"}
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
      <div className="bg-white text-black max-w-4xl mx-auto p-12 shadow-lg print:shadow-none" data-testid="quote-preview" data-company-name={quote.companyName || "Company Name"}>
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
                <span data-testid="preview-quote-number">{quote.number || "PREVIEW"}</span>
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

        {/* Payment Schedule */}
        {quote.paymentSchedule && (
          <div className="mb-12">
            <h3 className="text-sm font-medium mb-2">Payment Schedule</h3>
            <div className="text-sm text-gray-600 prose prose-sm max-w-none" data-testid="preview-payment-schedule" dangerouslySetInnerHTML={{ __html: quote.paymentSchedule }} />
          </div>
        )}

        {/* Terms and Conditions */}
        <div className="mb-12">
          <h3 className="text-sm font-medium mb-2">Terms and Conditions</h3>
          <div className="text-sm text-gray-600 space-y-1">
            {quote.terms ? (
              <div className="prose prose-sm max-w-none" data-testid="preview-terms" dangerouslySetInnerHTML={{ __html: quote.terms }} />
            ) : (
              <>
                <div>**Terms & Conditions:**</div>
                <div>1. **Proposal Validity:** This proposal remains valid for 30 days from the issue date.</div>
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
