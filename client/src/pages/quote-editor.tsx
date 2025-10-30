import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Save, Send, ArrowLeft, Eye, BookTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import QuoteForm, { QuoteFormRef } from "@/components/quote/quote-form";
import QuotePreview from "@/components/quote/quote-preview";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { InsertQuote, QuoteWithDetails } from "@shared/schema";
import { UpgradeModal } from "@/components/upgrade-modal";

export default function QuoteEditor() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [previewData, setPreviewData] = useState<QuoteWithDetails | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const quoteFormRef = useRef<QuoteFormRef>(null);

  // Fetch user data to get subscription tier
  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const isEditing = !!id;

  // Extract URL parameters for auto-filling form (from ProspectIQ)
  const urlParams = new URLSearchParams(window.location.search);
  const urlPrefilledData = {
    billTo: urlParams.get('billTo') || urlParams.get('clientName') || urlParams.get('name') || '',
    projectTitle: urlParams.get('projectTitle') || urlParams.get('title') || '',
    serviceType: urlParams.get('serviceType') || urlParams.get('customService') || urlParams.get('leadType') || '',
    clientEmail: urlParams.get('clientEmail') || urlParams.get('email') || '',
    clientPhone: urlParams.get('clientPhone') || urlParams.get('phone') || '',
    clientAddress: urlParams.get('clientAddress') || urlParams.get('address') || '',
    clientCompany: urlParams.get('clientCompany') || urlParams.get('company') || urlParams.get('name') || '',
  };

  // Fetch existing quote if editing
  const { data: quoteData, isLoading } = useQuery({
    queryKey: ["/api/quotes", id],
    enabled: isEditing,
  });

  const quote = (quoteData as any)?.quote as QuoteWithDetails | undefined;

  // Create quote mutation
  const createQuoteMutation = useMutation({
    mutationFn: async (data: InsertQuote) => {
      const response = await apiRequest("POST", "/api/quotes", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Quote created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/quote-limit"] });
      navigate("/quotes");
    },
    onError: (error: any) => {
      // Check if it's a limit reached error
      if (error.message && error.message.includes("Monthly quote limit reached")) {
        setShowUpgradeModal(true);
      } else {
        toast({ 
          title: "Error creating quote", 
          description: error.message,
          variant: "destructive" 
        });
      }
    },
  });

  // Update quote mutation
  const updateQuoteMutation = useMutation({
    mutationFn: async (data: Partial<QuoteWithDetails>) => {
      const response = await apiRequest("PUT", `/api/quotes/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Quote updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", id] });
      navigate("/quotes");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating quote", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Send quote mutation - calls the send endpoint that handles Traffic & email
  const sendQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const response = await apiRequest("POST", `/api/quotes/${quoteId}/send`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Quote sent successfully to client!" });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", id] });
      navigate("/quotes");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error sending quote", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleDownloadPDF = async () => {
    if (!quote) {
      toast({
        title: "Unable to generate PDF",
        description: "Please save the quote first",
        variant: "destructive"
      });
      return;
    }

    setIsGeneratingPDF(true);
    try {
      // Call server endpoint to generate PDF using generateQuotePDFKit
      const response = await fetch(`/api/quotes/${quote.id}/pdf`);
      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Quote-${quote.number}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({ title: "PDF downloaded successfully" });
    } catch (error: any) {
      toast({
        title: "Error generating PDF",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleSave = async (quoteData: any, lineItems: any[]) => {
    if (isEditing) {
      updateQuoteMutation.mutate({
        ...quoteData,
        lineItems
      });
    } else {
      createQuoteMutation.mutate({
        ...quoteData,
        lineItems
      });
    }
  };

  const handleSend = async (quoteData: any, lineItems: any[]) => {
    const dataToSend = {
      ...quoteData,
      status: "pending"
    };

    try {
      if (isEditing) {
        // Update existing quote first
        const response = await apiRequest("PUT", `/api/quotes/${id}`, {
          ...dataToSend,
          lineItems
        });
        const result = await response.json();
        
        // Then trigger the send endpoint (Traffic + Email)
        if (result.quote?.id) {
          sendQuoteMutation.mutate(result.quote.id);
        }
      } else {
        // Create new quote first
        const response = await apiRequest("POST", "/api/quotes", {
          ...dataToSend,
          lineItems
        });
        const result = await response.json();
        
        // Then trigger the send endpoint (Traffic + Email)
        if (result.quote?.id) {
          sendQuoteMutation.mutate(result.quote.id);
        }
      }
    } catch (error: any) {
      // Check if it's a limit reached error
      if (error.message && error.message.includes("Monthly quote limit reached")) {
        setShowUpgradeModal(true);
      } else {
        toast({ 
          title: "Error processing quote", 
          description: error.message,
          variant: "destructive" 
        });
      }
    }
  };

  const handlePreview = () => {
    // Always generate preview from current form data
    if (quoteFormRef.current) {
      const currentFormData = quoteFormRef.current.getCurrentFormData();
      setPreviewData(currentFormData);
    } else if (quote) {
      // Fallback to existing saved quote if ref not available
      setPreviewData(quote);
    }
    setIsPreviewOpen(true);
  };

  // Save quote as template mutation
  const saveAsTemplateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      const response = await apiRequest("POST", "/api/templates/from-quote", templateData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quote-templates"] });
      toast({ 
        title: "Template saved successfully",
        description: "Your quote has been saved as a template for future use" 
      });
      setShowSaveTemplateDialog(false);
      setTemplateName("");
      setTemplateDescription("");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error saving template", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSaveAsTemplate = () => {
    if (!quoteFormRef.current) {
      toast({
        title: "Unable to save template",
        description: "Please try again",
        variant: "destructive"
      });
      return;
    }

    const currentData = quoteFormRef.current.getCurrentFormData();
    
    saveAsTemplateMutation.mutate({
      name: templateName,
      description: templateDescription,
      terms: currentData.terms || "",
      lineItems: currentData.lineItems || [],
      laborRate: "50", // Default labor rate
      materialMarkup: "15", // Default material markup
      taxRate: currentData.taxRate?.toString() || "0",
    });
  };

  if (isEditing && isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium">Loading quote...</div>
          <div className="text-sm text-muted-foreground">Please wait while we fetch the quote details.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
        {/* Action Bar */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.history.back()}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  {quote?.number ? `Edit Quote ${quote.number}` : 'New Quote'}
                </h1>
                <p className="text-sm text-gray-500">
                  {quote?.id ? 'Modify existing quote' : "Draft - Number will be assigned when saved"}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  if (quoteFormRef.current) {
                    const currentData = quoteFormRef.current.getCurrentFormData();
                    setPreviewData(currentData);
                    setIsPreviewOpen(true);
                  }
                }}
                className="border-gray-300"
              >
                <Eye className="mr-2 h-4 w-4" />
                Preview
              </Button>

              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setShowSaveTemplateDialog(true)}
                className="border-gray-300"
                data-testid="button-save-template"
              >
                <BookTemplate className="mr-2 h-4 w-4" />
                Save to Template
              </Button>

              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  if (quoteFormRef.current) {
                    quoteFormRef.current.submitSave();
                  }
                }}
                disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                className="border-gray-300"
                data-testid="button-save-draft"
              >
                {(createQuoteMutation.isPending || updateQuoteMutation.isPending) ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Draft
                  </>
                )}
              </Button>

              <Button
                size="sm"
                type="button"
                onClick={() => {
                  if (quoteFormRef.current) {
                    quoteFormRef.current.submitSend();
                  }
                }}
                disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending || sendQuoteMutation.isPending}
                data-testid="button-send-quote"
              >
                {sendQuoteMutation.isPending ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Quote
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Quote Form */}
        <div className="flex-1 overflow-auto">
          <QuoteForm
            ref={quoteFormRef}
            quote={quote}
            urlPrefilledData={!isEditing ? urlPrefilledData : undefined}
            onSave={handleSave}
            onSend={handleSend}
            isLoading={createQuoteMutation.isPending || updateQuoteMutation.isPending}
            onPreviewData={setPreviewData}
          />
        </div>

        {/* Preview Dialog */}
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>
                Preview Quote
              </DialogTitle>
            </DialogHeader>
            <QuotePreview quote={previewData || quote} />
          </DialogContent>
        </Dialog>

        {/* Save to Template Dialog */}
        <Dialog open={showSaveTemplateDialog} onOpenChange={setShowSaveTemplateDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Save Quote as Template</DialogTitle>
              <DialogDescription>
                Save this quote configuration as a reusable template. The template will include line items, pricing settings, and terms.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="template-name">Template Name *</Label>
                <Input
                  id="template-name"
                  placeholder="e.g., Residential Roofing"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  data-testid="input-template-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="template-description">Description (Optional)</Label>
                <Textarea
                  id="template-description"
                  placeholder="Describe what this template is for..."
                  value={templateDescription}
                  onChange={(e) => setTemplateDescription(e.target.value)}
                  rows={3}
                  data-testid="input-template-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowSaveTemplateDialog(false);
                  setTemplateName("");
                  setTemplateDescription("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveAsTemplate}
                disabled={!templateName.trim() || saveAsTemplateMutation.isPending}
                data-testid="button-confirm-save-template"
              >
                {saveAsTemplateMutation.isPending ? "Saving..." : "Save Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Upgrade Modal */}
        <UpgradeModal
          open={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          feature="Creating more than 10 quotes per month"
          currentTier={(userData as any)?.user?.subscriptionTier || "free"}
          requiredTier="premium"
        />
      </div>
  );
}