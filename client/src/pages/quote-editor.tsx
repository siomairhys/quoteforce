import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Save, Send, X, ArrowLeft, Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ResponsiveLayout from "@/components/layout/responsive-layout";
import QuoteForm from "@/components/quote/quote-form";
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
      navigate("/");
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
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            {/* Left side - Navigation and Title */}
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate("/dashboard")} 
                className="text-gray-600 hover:text-gray-900"
                data-testid="button-back"
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back
              </Button>
              
              <div className="border-l border-gray-200 pl-4">
                <h1 className="text-2xl font-bold text-gray-900" data-testid="page-title">
                  {isEditing ? "Edit Quote" : "New Quote"}
                </h1>
                <p className="text-sm text-gray-500 mt-1" data-testid="quote-number">
                  {quote?.number || "Draft - Number will be assigned when saved"}
                </p>
              </div>
            </div>

            {/* Right side - Action Menu */}
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsPreviewOpen(true)}
                className="text-gray-600 hover:text-gray-900"
                data-testid="button-preview"
              >
                <Eye className="mr-2 h-4 w-4" />
                Preview
              </Button>

              {isEditing && quote && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDownloadPDF}
                  disabled={isGeneratingPDF}
                  className="text-gray-600 hover:text-gray-900"
                  data-testid="button-download-pdf"
                >
                  <Download className="mr-2 h-4 w-4" />
                  PDF
                </Button>
              )}

              <div className="border-l border-gray-200 pl-3 flex gap-2">
                <Button
                  variant="outline"
                  disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                  data-testid="button-save-draft"
                  className="border-gray-200 text-gray-700 hover:bg-gray-50"
                >
                  <Save className="mr-2 h-4 w-4" />
                  Save Draft
                </Button>
                
                <Button
                  disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                  data-testid="button-send-quote"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send Quote
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Quote Form */}
        <div className="flex-1 overflow-auto">
          <QuoteForm
            quote={quote}
            onSave={handleSave}
            onSend={handleSend}
            isLoading={createQuoteMutation.isPending || updateQuoteMutation.isPending}
          />
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              Preview Quote
              <Button variant="ghost" size="sm" onClick={() => setIsPreviewOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>
          <QuotePreview quote={quote} />
        </DialogContent>
      </Dialog>
    </ResponsiveLayout>
  );
}
