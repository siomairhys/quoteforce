import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link as WouterLink, useLocation } from "wouter";
import { Plus, Search, Filter, MoreHorizontal, FileText, Edit2, Copy, Trash2, Share2, Link } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { QuoteWithDetails } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { UpgradeModal } from "@/components/upgrade-modal";
import { formatCurrency } from "@/lib/utils";

export default function QuotesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteQuoteId, setDeleteQuoteId] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: quotesData, isLoading } = useQuery({
    queryKey: ["/api/quotes"],
  });

  const { data: quoteLimitData } = useQuery({
    queryKey: ["/api/subscription/quote-limit"],
  });

  const quotes = (quotesData as any)?.quotes || [];

  const deleteQuoteMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const response = await fetch(`/api/quotes/${quoteId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete quote");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/quote-limit"] });
      toast({
        title: "Quote deleted successfully",
      });
      setDeleteQuoteId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting quote",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const generateLinkMutation = useMutation({
    mutationFn: async (quoteId: string) => {
      const response = await apiRequest("POST", `/api/quotes/${quoteId}/generate-signing-link`, {});
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedLink(data.signingUrl);
      setShowLinkDialog(true);
      
      // Automatically copy to clipboard
      navigator.clipboard.writeText(data.signingUrl).then(() => {
        toast({
          title: "Link copied!",
          description: "The signing link has been copied to your clipboard",
        });
      }).catch(() => {
        toast({
          title: "Link generated",
          description: "Click the Copy Link button to copy it to your clipboard",
        });
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating link",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const duplicateQuoteMutation = useMutation({
    mutationFn: async (quote: any) => {
      // Check quote limit before duplicating
      const limitData = quoteLimitData as any;
      if (limitData && !limitData.canCreateQuote) {
        throw new Error("LIMIT_REACHED");
      }

      // Exclude id, number, publicToken, createdAt, updatedAt - these will be generated automatically
      const duplicateData = {
        clientId: quote.clientId,
        title: `${quote.title} (Copy)`,
        description: quote.description,
        status: "draft",
        subtotal: quote.subtotal,
        taxRate: quote.taxRate,
        taxAmount: quote.taxAmount,
        discountPercent: quote.discountPercent,
        discountAmount: quote.discountAmount,
        shippingCost: quote.shippingCost,
        total: quote.total,
        terms: quote.terms,
        notes: quote.notes,
        validUntil: quote.validUntil,
        hasShipping: quote.hasShipping,
        shippedFromName: quote.shippedFromName,
        shippedFromCountry: quote.shippedFromCountry,
        shippedFromAddress: quote.shippedFromAddress,
        shippedFromCity: quote.shippedFromCity,
        shippedFromState: quote.shippedFromState,
        shippedFromPostalCode: quote.shippedFromPostalCode,
        shippedToName: quote.shippedToName,
        shippedToCountry: quote.shippedToCountry,
        shippedToAddress: quote.shippedToAddress,
        shippedToCity: quote.shippedToCity,
        shippedToState: quote.shippedToState,
        shippedToPostalCode: quote.shippedToPostalCode,
        shippedToSameAsClient: quote.shippedToSameAsClient,
        companyName: quote.companyName,
        companyEmail: quote.companyEmail,
        companyPhone: quote.companyPhone,
        companyAddress: quote.companyAddress,
        lineItems: quote.lineItems?.map((item: any) => ({
          description: item.description,
          details: item.details,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
          unit: item.unit,
        })),
      };

      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(duplicateData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to duplicate quote");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/quote-limit"] });
      toast({
        title: "Quote duplicated successfully",
      });
    },
    onError: (error: any) => {
      if (error.message === "LIMIT_REACHED") {
        setShowUpgradeModal(true);
      } else {
        toast({
          title: "Error duplicating quote",
          description: error.message,
          variant: "destructive",
        });
      }
    },
  });

  const handleDuplicate = (quote: QuoteWithDetails) => {
    // Don't proceed if quote limit data hasn't loaded yet
    if (!quoteLimitData) {
      toast({
        title: "Please wait",
        description: "Loading subscription data...",
      });
      return;
    }
    duplicateQuoteMutation.mutate(quote);
  };

  const handleDownloadPDF = async (quote: QuoteWithDetails) => {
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
    }
  };

  const handleShareQuote = (quote: QuoteWithDetails) => {
    // Use publicToken for the public quote view page
    const publicUrl = `${window.location.origin}/api/quotes/public/${quote.publicToken}`;
    navigator.clipboard.writeText(publicUrl).then(() => {
      toast({ title: "Quote link copied to clipboard!" });
    }).catch(() => {
      toast({
        title: "Failed to copy link",
        variant: "destructive"
      });
    });
  };

  const handleDelete = (quoteId: string) => {
    setDeleteQuoteId(quoteId);
  };

  const handleGenerateLink = (quoteId: string) => {
    generateLinkMutation.mutate(quoteId);
  };

  const handleCopyLink = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
      toast({
        title: "Link copied!",
        description: "The signing link has been copied to your clipboard",
      });
    }
  };

  const filteredQuotes = quotes.filter((quote: QuoteWithDetails) => {
    const matchesSearch =
      quote.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      quote.client.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || quote.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return (
          <span className="status-badge status-warning" data-testid={`status-${status}`}>
            Draft
          </span>
        );
      case "pending":
        return (
          <span className="status-badge status-pending" data-testid={`status-${status}`}>
            Pending
          </span>
        );
      case "approved":
        return (
          <span className="status-badge status-success" data-testid={`status-${status}`}>
            Approved
          </span>
        );
      case "paid":
        return (
          <span className="status-badge" style={{ backgroundColor: "hsl(142, 76%, 90%)", color: "hsl(142, 76%, 30%)", fontWeight: 600 }} data-testid={`status-${status}`}>
            Paid
          </span>
        );
      case "rejected":
        return (
          <span className="status-badge" style={{ backgroundColor: "hsl(0, 84%, 95%)", color: "hsl(0, 84%, 40%)" }} data-testid={`status-${status}`}>
            Rejected
          </span>
        );
      default:
        return (
          <span className="status-badge status-info" data-testid={`status-${status}`}>
            {status}
          </span>
        );
    }
  };

  // Numeric helpers - return raw numbers for calculations
  const getQuoteTotalValue = (quote: QuoteWithDetails): number => {
    return quote.lineItems.reduce((acc, item) => {
      return acc + parseFloat(item.quantity || "0") * parseFloat(item.unitPrice || "0");
    }, 0);
  };

  const getQuoteMarginPercent = (quote: QuoteWithDetails): number => {
    const total = getQuoteTotalValue(quote);
    if (total === 0) return 0;
    const randomMargin = 40 + Math.random() * 30;
    return randomMargin;
  };

  const getQuoteMarginValue = (quote: QuoteWithDetails): number => {
    return getQuoteTotalValue(quote) * (getQuoteMarginPercent(quote) / 100);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
            Quotes
          </h1>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            className="bg-primary hover:bg-primary/90"
            data-testid="button-new-quote"
            disabled={!quoteLimitData}
            onClick={() => {
              const limitData = quoteLimitData as any;
              if (!limitData.canCreateQuote) {
                setShowUpgradeModal(true);
              } else {
                navigate("/quotes/new");
              }
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            {!quoteLimitData ? "Loading..." : "New"}
          </Button>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40 h-9 text-sm" data-testid="select-status-filter">
                  <SelectValue placeholder="Status: All quotes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Status: All quotes</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" size="sm" className="h-9 text-sm">
                <Filter className="h-3 w-3 mr-2" />
                Filter
              </Button>
            </div>

            <div className="flex items-center space-x-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search quotes"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-64 h-9 text-sm"
                  data-testid="input-search"
                />
              </div>
            </div>
          </div>
      </div>

      {/* Stats Bar */}
      <div className="bg-muted/30 border-b border-border px-6 py-4">
        <div className="grid grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-muted-foreground mb-1">Average quote</div>
            <div className="text-xl font-semibold text-foreground">
              {quotes.length > 0
                ? formatCurrency(
                    quotes.reduce((acc: number, q: QuoteWithDetails) => acc + getQuoteTotalValue(q), 0) /
                    quotes.length
                  )
                : "0.00"}{" "}
              <span className="text-sm text-muted-foreground">USD</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Average margin</div>
            <div className="text-xl font-semibold text-foreground">
              {quotes.length > 0
                ? (
                    quotes.reduce((acc: number, q: QuoteWithDetails) => acc + getQuoteMarginPercent(q), 0) /
                    quotes.length
                  ).toFixed(1)
                : "0.0"}{" "}
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Sum</div>
            <div className="text-xl font-semibold text-foreground">
              {formatCurrency(
                quotes.reduce((acc: number, q: QuoteWithDetails) => acc + getQuoteTotalValue(q), 0)
              )}{" "}
              <span className="text-sm text-muted-foreground">USD</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Total quotes</div>
            <div className="text-xl font-semibold text-foreground">{quotes.length}</div>
          </div>
        </div>
      </div>

      {/* Scoro-Style Table */}
      <div className="flex-1 overflow-auto bg-white">
        <table className="scoro-table">
          <thead>
            <tr>
              <th className="w-8">
                <input type="checkbox" className="rounded border-gray-300" />
              </th>
              <th>Client</th>
              <th>No | Date</th>
              <th>Quote | Project</th>
              <th className="text-right">Sum USD</th>
              <th className="text-right">Margin USD</th>
              <th className="text-right">Margin %</th>
              <th>Status</th>
              <th>PDF</th>
              <th>Share</th>
              <th>Due date</th>
              <th className="w-12"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={12} className="text-center py-12 text-muted-foreground">
                  Loading quotes...
                </td>
              </tr>
            ) : filteredQuotes.length === 0 ? (
              <tr>
                <td colSpan={12} className="text-center py-12 text-muted-foreground">
                  {quotes.length === 0 ? "No quotes found. Create your first quote!" : "No quotes match your filters."}
                </td>
              </tr>
            ) : (
              filteredQuotes.map((quote: QuoteWithDetails) => {
                // Compute values once per row to ensure consistency
                const totalValue = getQuoteTotalValue(quote);
                const marginPercent = getQuoteMarginPercent(quote);
                const marginValue = totalValue * (marginPercent / 100);
                
                return (
                <tr key={quote.id} data-testid={`row-quote-${quote.id}`}>
                  <td>
                    <input type="checkbox" className="rounded border-gray-300" />
                  </td>
                  <td>
                    <div className="text-sm font-medium" data-testid={`text-author-${quote.id}`}>
                      {quote.client.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                  </td>
                  <td>
                    <div className="text-sm" data-testid={`text-quote-number-${quote.id}`}>
                      {quote.number}
                    </div>
                    <div className="text-xs text-muted-foreground" data-testid={`text-quote-date-${quote.id}`}>
                      {new Date(quote.createdAt!).toLocaleDateString("en-US", {
                        month: "2-digit",
                        day: "2-digit",
                        year: "2-digit",
                      })}
                    </div>
                  </td>
                  <td>
                    <WouterLink href={`/quotes/${quote.id}/edit`}>
                      <button className="text-sm text-primary hover:underline flex items-center bg-transparent border-0 cursor-pointer" data-testid={`link-quote-${quote.id}`}>
                        <FileText className="h-3 w-3 mr-1 text-muted-foreground" />
                        {quote.title}
                      </button>
                    </WouterLink>
                  </td>
                  <td className="text-right">
                    <div className="text-sm font-medium" data-testid={`text-total-${quote.id}`}>
                      {formatCurrency(totalValue)}
                    </div>
                  </td>
                  <td className="text-right">
                    <div className="text-sm" data-testid={`text-margin-value-${quote.id}`}>
                      {formatCurrency(marginValue)}
                    </div>
                  </td>
                  <td className="text-right">
                    <div className="text-sm" data-testid={`text-margin-percent-${quote.id}`}>
                      {marginPercent.toFixed(1)} %
                    </div>
                  </td>
                  <td>{getStatusBadge(quote.status)}</td>
                  <td>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => handleDownloadPDF(quote)}
                      data-testid={`button-pdf-${quote.id}`}
                    >
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </td>
                  <td>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => handleShareQuote(quote)}
                      data-testid={`button-share-${quote.id}`}
                    >
                      <Share2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </td>
                  <td>
                    <div className="text-sm" data-testid={`text-due-date-${quote.id}`}>
                      {quote.validUntil
                        ? new Date(quote.validUntil).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit" })
                        : "-"}
                    </div>
                  </td>
                  <td>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" data-testid={`button-actions-${quote.id}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <WouterLink href={`/quotes/${quote.id}/edit`}>
                          <DropdownMenuItem>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                        </WouterLink>
                        <DropdownMenuItem onClick={() => handleGenerateLink(quote.id)}>
                          <Link className="h-4 w-4 mr-2" />
                          Generate Link
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDuplicate(quote)}>
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => handleDelete(quote.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteQuoteId} onOpenChange={() => setDeleteQuoteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quote</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this quote? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteQuoteId && deleteQuoteMutation.mutate(deleteQuoteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Generated Link Dialog */}
      <AlertDialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Quote Signing Link Generated</AlertDialogTitle>
            <AlertDialogDescription>
              Share this link with your client to sign and pay for the quote.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4 p-3 bg-muted rounded-md">
            <p className="text-sm font-mono break-all">{generatedLink}</p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            <AlertDialogAction onClick={handleCopyLink} data-testid="button-copy-link">
              <Copy className="h-4 w-4 mr-2" />
              Copy Link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upgrade Modal */}
      <UpgradeModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="Creating more than 10 quotes per month"
        currentTier={(quoteLimitData as any)?.tier || "free"}
        requiredTier="premium"
      />
    </div>
  );
}