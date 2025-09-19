import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Save, Send, X, ArrowLeft, Download } from "lucide-react";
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
    mutationFn: async ({ quoteData, lineItems }: { quoteData: InsertQuote; lineItems: any[] }) => {
      // First create the quote
      const quoteResponse = await apiRequest("POST", "/api/quotes", quoteData);
      const { quote } = await quoteResponse.json();
      
      // Then create line items if any
      if (lineItems && lineItems.length > 0) {
        for (const lineItem of lineItems) {
          await apiRequest("POST", `/api/quotes/${quote.id}/line-items`, {
            description: lineItem.description || "Item",
            details: lineItem.details || "",
            quantity: parseFloat(lineItem.quantity || "1"),
            unitPrice: parseFloat(lineItem.unitPrice || "0"),
            total: parseFloat(lineItem.total || "0"),
            unit: lineItem.unit || "ea",
            sortOrder: lineItem.sortOrder || 0
          });
        }
      }
      
      return { quote };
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
      createQuoteMutation.mutate({ quoteData, lineItems });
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
      createQuoteMutation.mutate({ quoteData: dataToSend, lineItems });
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
        <header className="bg-card border-b border-border px-4 md:px-6 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} data-testid="button-back">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Quotes
              </Button>
              <div>
                <h3 className="text-xl font-semibold" data-testid="page-title">
                  {isEditing ? "Edit Quote" : "Create New Quote"}
                </h3>
                <p className="text-sm text-muted-foreground" data-testid="quote-number">
                  {quote?.number || "Quote number will be generated"}
                </p>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                onClick={() => setIsPreviewOpen(true)}
                data-testid="button-preview"
              >
                Preview
              </Button>
              {isEditing && quote && (
                <Button
                  variant="outline"
                  onClick={handleDownloadPDF}
                  disabled={isGeneratingPDF}
                  data-testid="button-download-pdf"
                >
                  <Download className="mr-2 h-4 w-4" />
                  {isGeneratingPDF ? "Generating..." : "Download PDF"}
                </Button>
              )}
              <Button
                variant="outline"
                disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                data-testid="button-save-draft"
              >
                <Save className="mr-2 h-4 w-4" />
                Save Draft
              </Button>
              <Button
                disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                data-testid="button-send-quote"
              >
                <Send className="mr-2 h-4 w-4" />
                Send Quote
              </Button>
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
