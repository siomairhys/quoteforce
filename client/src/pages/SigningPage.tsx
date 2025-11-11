import { useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarIcon, CheckCircle2, Loader2, FileText, PenTool, Upload, Download } from "lucide-react";
import { format } from "date-fns";
import QuotePreview from "@/components/quote/quote-preview";
import { apiRequest } from "@/lib/queryClient";
import type { QuoteWithDetails, ProposalWithDetails } from "@shared/schema";

interface SigningPageData {
  quote?: QuoteWithDetails;
  proposal?: ProposalWithDetails;
  alreadySigned: boolean;
}

export default function SigningPage() {
  const { token } = useParams();
  const [location] = useLocation();
  const isProposal = location.startsWith('/sign-proposal/');
  const [clientName, setClientName] = useState("");
  const [clientTitle, setClientTitle] = useState("");
  const [clientDate, setClientDate] = useState<Date>(new Date());
  const [clientSignature, setClientSignature] = useState("");
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedForPreview, setSavedForPreview] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, string>>({});
  const signatureCanvasRef = useRef<SignatureCanvas | null>(null);
  
  // For quotes, only signature is needed
  const isQuote = !isProposal;

  // Fetch quote or proposal by signing token (PUBLIC API)
  const apiEndpoint = isProposal ? `/api/sign-proposal/${token}` : `/api/sign/${token}`;
  const { data, isLoading, error } = useQuery<SigningPageData>({
    queryKey: [apiEndpoint],
    retry: false,
  });

  // Submit signature mutation
  const submitMutation = useMutation({
    mutationFn: async () => {
      // For quotes, only send signature. For proposals, send all fields
      const signatureData = isQuote ? {
        clientSignature,
      } : {
        clientName,
        clientTitle,
        clientDate: clientDate.toISOString(),
        clientSignature,
      };
      const submitEndpoint = isProposal ? `/api/sign-proposal/${token}` : `/api/sign/${token}`;
      const response = await apiRequest('POST', submitEndpoint, signatureData);
      return response.json();
    },
    onSuccess: async (responseData) => {
      setSubmitted(true);
      
      // For quotes, redirect to payment page after signing
      if (!isProposal && responseData.paymentUrl) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // Show success message briefly
        window.location.href = responseData.paymentUrl;
      }
    },
    onError: (error) => {
      alert(error.message || 'Failed to submit signature. Please try again.');
    },
  });

  const handleSaveForPreview = () => {
    // For quotes, only signature is required
    if (isQuote) {
      if (!clientSignature) {
        alert('Please add your signature');
        return;
      }
      setPreviewData({ 'Signature': clientSignature });
      setSavedForPreview(true);
      return;
    }
    
    // For proposals, all fields are required
    if (!clientName.trim()) {
      alert('Please enter your name');
      return;
    }
    if (!clientTitle.trim()) {
      alert('Please enter your title');
      return;
    }
    if (!clientSignature) {
      alert('Please add your signature');
      return;
    }

    // Save preview data
    const previewValues: Record<string, string> = {
      'Signature': clientSignature,
      'Printed Name': clientName,
      'Title': clientTitle,
      'Date': format(clientDate, 'PPP'),
    };

    setPreviewData(previewValues);
    setSavedForPreview(true);
  };

  const handleSubmit = () => {
    if (!savedForPreview) {
      alert('Please save your information first to preview it, then click Sign to finalize.');
      return;
    }

    submitMutation.mutate();
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setClientSignature(reader.result as string);
        setShowSignatureModal(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveSignature = () => {
    if (signatureCanvasRef.current && !signatureCanvasRef.current.isEmpty()) {
      setClientSignature(signatureCanvasRef.current.toDataURL());
      setShowSignatureModal(false);
    } else {
      alert('Please draw your signature first');
    }
  };

  const handleClearSignature = () => {
    signatureCanvasRef.current?.clear();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Invalid Link</CardTitle>
            <CardDescription>
              This signing link is invalid or has expired.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (data.alreadySigned) {
    const signedDoc = isProposal ? data.proposal : data.quote;
    const signedAt = signedDoc?.signedAt;
    
    // For quotes: If signed but not paid, redirect to payment method selection page
    if (!isProposal && data.quote && !data.quote.paidAt && data.quote.paymentToken) {
      window.location.href = `/choose-payment/${data.quote.paymentToken}`;
      return (
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
    }
    
    const handleDownloadPDF = async () => {
      if (!token) return;
      
      try {
        // Use public token-based PDF endpoint
        const endpoint = isProposal ? `/api/sign-proposal/${token}/pdf` : `/api/sign/${token}/pdf`;
        const response = await fetch(endpoint);
        
        if (!response.ok) throw new Error('Failed to download PDF');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const downloadLink = window.document.createElement('a');
        downloadLink.href = url;
        downloadLink.download = `${isProposal ? 'Proposal' : 'Quote'}-${signedDoc?.number || 'document'}.pdf`;
        window.document.body.appendChild(downloadLink);
        downloadLink.click();
        window.document.body.removeChild(downloadLink);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        alert('Failed to download PDF. Please try again.');
      }
    };
    
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              Document Already Signed
            </CardTitle>
            <CardDescription>
              This {isProposal ? 'proposal' : 'quote'} was signed on {signedAt ? format(new Date(signedAt), 'PPP') : 'a previous date'}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleDownloadPDF}
              className="w-full"
              size="lg"
              data-testid="button-download-pdf"
            >
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    const signedDoc = isProposal ? data.proposal : data.quote;
    
    const handleDownloadPDF = async () => {
      if (!token) return;
      
      try {
        // Use public token-based PDF endpoint
        const endpoint = isProposal ? `/api/sign-proposal/${token}/pdf` : `/api/sign/${token}/pdf`;
        const response = await fetch(endpoint);
        
        if (!response.ok) throw new Error('Failed to download PDF');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const downloadLink = window.document.createElement('a');
        downloadLink.href = url;
        downloadLink.download = `${isProposal ? 'Proposal' : 'Quote'}-${signedDoc?.number || 'document'}.pdf`;
        window.document.body.appendChild(downloadLink);
        downloadLink.click();
        window.document.body.removeChild(downloadLink);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        alert('Failed to download PDF. Please try again.');
      }
    };
    
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              {isProposal ? 'Proposal' : 'Quote'} Signed Successfully!
            </CardTitle>
            <CardDescription>
              {isProposal 
                ? "Thank you for signing this proposal. A confirmation has been sent to the contractor."
                : "Redirecting you to payment..."
              }
            </CardDescription>
          </CardHeader>
          {isProposal && (
            <CardContent>
              <Button 
                onClick={handleDownloadPDF}
                className="w-full"
                size="lg"
                data-testid="button-download-pdf-success"
              >
                <Download className="mr-2 h-4 w-4" />
                Download Signed Proposal
              </Button>
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  const documentData = isProposal ? data.proposal : data.quote;
  if (!documentData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Document Not Found</CardTitle>
            <CardDescription>
              The requested document could not be found.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // DocuSeal-style split layout
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Top Header */}
      <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-gray-700" />
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              {documentData.title || (isProposal ? 'Proposal' : 'Quote')}
            </h1>
            <p className="text-sm text-gray-500">
              Review and sign this {isProposal ? 'proposal' : 'quote'}
            </p>
          </div>
        </div>
        <Button
          size="lg"
          data-testid="button-sign-submit"
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
          className="min-w-[140px]"
        >
          {submitMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing...
            </>
          ) : (
            <>
              <PenTool className="mr-2 h-4 w-4" />
              Sign Document
            </>
          )}
        </Button>
      </div>

      {/* Main Content: Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Document Preview */}
        <div className="flex-1 overflow-auto bg-gray-50 p-6">
          <div className="max-w-4xl mx-auto">
            <QuotePreview quote={documentData} clientSignatureData={savedForPreview ? previewData : undefined} />
          </div>
        </div>

        {/* Right: Fields Sidebar */}
        <div className="w-96 bg-white border-l flex flex-col overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <PenTool className="h-5 w-5" />
              Fields to Complete
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Fill in all required fields below
            </p>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-6">
            {!savedForPreview && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-900">
                  {isQuote 
                    ? "Add your signature below, then click Save & Preview to see how it will appear in the document."
                    : "Fill in your information below, then click Save & Preview to see how it will appear in the document."
                  }
                </p>
              </div>
            )}
            
            {savedForPreview && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-green-900">
                  ✓ Your information has been saved. Review the document on the left, then click <strong>"Sign Document"</strong> at the top to finalize.
                </p>
              </div>
            )}

            {/* For proposals, show all fields */}
            {isProposal && (
              <>
                {/* Client Name */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">
                      1
                    </div>
                    <Label htmlFor="client-name" className="text-sm font-medium">
                      Client Name <span className="text-red-500">*</span>
                    </Label>
                  </div>
                  <Input
                    id="client-name"
                    data-testid="input-client-name"
                    placeholder="Enter your full name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Client Title */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">
                      2
                    </div>
                    <Label htmlFor="client-title" className="text-sm font-medium">
                      Client Title <span className="text-red-500">*</span>
                    </Label>
                  </div>
                  <Input
                    id="client-title"
                    data-testid="input-client-title"
                    placeholder="Enter your title (e.g., CEO, Manager)"
                    value={clientTitle}
                    onChange={(e) => setClientTitle(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Date */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">
                      3
                    </div>
                    <Label className="text-sm font-medium">
                      Date <span className="text-red-500">*</span>
                    </Label>
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        data-testid="button-date-picker"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(clientDate, 'PPP')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={clientDate}
                        onSelect={(date) => {
                          if (date) {
                            setClientDate(date);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}

            {/* Client Signature - shown for both quotes and proposals */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">
                  {isQuote ? '1' : '4'}
                </div>
                <Label className="text-sm font-medium">
                  Client Signature <span className="text-red-500">*</span>
                </Label>
              </div>
              <div>
                {clientSignature ? (
                  <div className="border-2 border-gray-300 rounded-lg p-4 bg-white">
                    <img src={clientSignature} alt="Client Signature" className="max-h-24 mx-auto" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 w-full text-xs"
                      onClick={() => setClientSignature("")}
                      data-testid="button-remove-signature"
                    >
                      Remove Signature
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setShowSignatureModal(true)}
                    data-testid="button-add-signature"
                  >
                    <PenTool className="mr-2 h-4 w-4" />
                    Add Signature
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Save & Preview Button */}
          <div className="p-4 border-t bg-white">
            <Button
              className="w-full"
              size="lg"
              variant={savedForPreview ? "outline" : "default"}
              data-testid="button-save-preview"
              onClick={handleSaveForPreview}
            >
              {savedForPreview ? (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
                  Update Preview
                </>
              ) : (
                'Save & Preview'
              )}
            </Button>
          </div>

          {/* Bottom sticky submit button for mobile */}
          <div className="p-4 border-t bg-gray-50 md:hidden">
            <Button
              className="w-full"
              size="lg"
              data-testid="button-sign-submit-mobile"
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing...
                </>
              ) : (
                <>
                  <PenTool className="mr-2 h-4 w-4" />
                  Sign Proposal
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Signature Modal */}
      <Dialog open={showSignatureModal} onOpenChange={setShowSignatureModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Your Signature</DialogTitle>
            <DialogDescription>
              Draw your signature or upload an image
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Signature Canvas */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Draw Signature</Label>
              <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white">
                <SignatureCanvas
                  ref={signatureCanvasRef}
                  canvasProps={{
                    className: 'w-full h-40 cursor-crosshair',
                  }}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 text-xs"
                onClick={handleClearSignature}
                data-testid="button-clear-canvas"
              >
                Clear Canvas
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            {/* Upload Signature */}
            <div>
              <Label className="text-sm font-medium mb-2 block">Upload Signature Image</Label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="w-8 h-8 mb-2 text-gray-500" />
                    <p className="mb-2 text-sm text-gray-500">
                      <span className="font-semibold">Click to upload</span>
                    </p>
                    <p className="text-xs text-gray-500">PNG, JPG or GIF</p>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleSignatureUpload}
                    data-testid="input-signature-upload"
                  />
                </label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowSignatureModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveSignature}
              data-testid="button-save-signature"
            >
              Save Signature
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
