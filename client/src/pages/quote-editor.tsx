import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Save, Send, X, ArrowLeft, Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ResponsiveLayout from "@/components/layout/responsive-layout";
import QuoteForm, { QuoteFormRef } from "@/components/quote/quote-form";
import QuotePreview from "@/components/quote/quote-preview";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { InsertQuote, QuoteWithDetails } from "@shared/schema";
import { generateQuotePDF, downloadPDF } from "@/lib/pdf-generator";

export default function QuoteEditor() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [previewData, setPreviewData] = useState<QuoteWithDetails | null>(null);
  const quoteFormRef = useRef<QuoteFormRef>(null);

  const isEditing = !!id;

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
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating quote", 
        description: error.message,
        variant: "destructive" 
      });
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
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating quote", 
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
      const pdfBlob = await generateQuotePDF(quote);
      downloadPDF(pdfBlob, `Quote-${quote.number}.pdf`);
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

    if (isEditing) {
      updateQuoteMutation.mutate({
        ...dataToSend,
        lineItems
      });
    } else {
      createQuoteMutation.mutate({
        ...dataToSend,
        lineItems
      });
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

  if (isEditing && isLoading) {
    return (
      <ResponsiveLayout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-medium">Loading quote...</div>
            <div className="text-sm text-muted-foreground">Please wait while we fetch the quote details.</div>
          </div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      {/* Floating Header aligned with QuoteForce */}
      <div className="px-6 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/dashboard")}
                  className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
                <div className="border-l border-gray-300 pl-4">
                  <h1 className="text-xl font-semibold text-gray-900">
                    {isEditing ? `Edit Quote ${quote?.number}` : "New Quote"}
                  </h1>
                  <p className="text-sm text-gray-500">
                    {isEditing ? "Modify existing quote" : "Draft - Number will be assigned when saved"}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreview}
                  className="border-gray-300 hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Preview
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    // Get current form data and save as draft
                    const formData = document.querySelector('form');
                    if (formData) {
                      // Trigger save functionality
                      const saveEvent = new Event('submit');
                      formData.dispatchEvent(saveEvent);
                    }
                  }}
                  disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                  className="border-gray-300 hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900"
                >
                  <Save className="mr-2 h-4 w-4" />
                  Save Draft
                </Button>

                <Button
                  size="sm"
                  onClick={async () => {
                    // Get current form data and send quote
                    const formData = document.querySelector('form');
                    if (formData) {
                      // This will trigger the send functionality
                      const sendEvent = new CustomEvent('send-quote');
                      formData.dispatchEvent(sendEvent);
                    }
                  }}
                  disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-md"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send Quote
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Quote Form */}
        <div className="flex-1 overflow-auto">
          <QuoteForm
            ref={quoteFormRef}
            quote={quote}
            onSave={handleSave}
            onSend={handleSend}
            isLoading={createQuoteMutation.isPending || updateQuoteMutation.isPending}
            onPreviewData={setPreviewData}
          />
        </div>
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
    </ResponsiveLayout>
  );
}