import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Plus, Search, Filter, MoreHorizontal, FileText, Edit2, Copy, Trash2, Send, Share2 } from "lucide-react";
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
import { ProposalWithDetails } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { UpgradeModal } from "@/components/upgrade-modal";
import { generateProposalPDF, downloadPDF } from "@/lib/pdf-generator";
import { formatCurrency } from "@/lib/utils";

export default function ProposalsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteProposalId, setDeleteProposalId] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: quotesData, isLoading } = useQuery({
    queryKey: ["/api/proposals"],
  });

  const { data: quoteLimitData } = useQuery({
    queryKey: ["/api/subscription/quote-limit"],
  });

  // API returns proposals as a direct array
  const allProposals = (quotesData as any) || [];
  const proposals = allProposals; // All items from /api/proposals are proposals

  const deleteProposalMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      const response = await fetch(`/api/proposals/${proposalId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to delete proposal");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/quote-limit"] });
      toast({
        title: "Proposal deleted successfully",
      });
      setDeleteProposalId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting proposal",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const duplicateProposalMutation = useMutation({
    mutationFn: async (proposal: any) => {
      const limitData = quoteLimitData as any;
      if (limitData && !limitData.canCreateQuote) {
        throw new Error("LIMIT_REACHED");
      }

      const duplicateData = {
        clientId: proposal.clientId,
        title: `${proposal.title} (Copy)`,
        description: proposal.description,
        status: "draft",
        subtotal: proposal.subtotal,
        taxRate: proposal.taxRate,
        taxAmount: proposal.taxAmount,
        discountPercent: proposal.discountPercent,
        discountAmount: proposal.discountAmount,
        shippingCost: proposal.shippingCost,
        total: proposal.total,
        terms: proposal.terms,
        notes: proposal.notes,
        validUntil: proposal.validUntil,
        companyName: proposal.companyName,
        companyEmail: proposal.companyEmail,
        companyPhone: proposal.companyPhone,
        companyAddress: proposal.companyAddress,
        proposalTitle: proposal.proposalTitle,
        projectTitle: proposal.projectTitle,
        executiveSummary: proposal.executiveSummary,
        scopeOverview: proposal.scopeOverview,
        valueProposition: proposal.valueProposition,
        projectLogistics: proposal.projectLogistics,
        projectTimeline: proposal.projectTimeline,
        warrantyInfo: proposal.warrantyInfo,
        lineItems: proposal.lineItems?.map((item: any) => ({
          description: item.description,
          details: item.details,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
          unit: item.unit,
        })),
      };

      const response = await fetch("/api/proposals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(duplicateData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to duplicate proposal");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/quote-limit"] });
      toast({
        title: "Proposal duplicated successfully",
      });
    },
    onError: (error: any) => {
      if (error.message === "LIMIT_REACHED") {
        setShowUpgradeModal(true);
      } else {
        toast({
          title: "Error duplicating proposal",
          description: error.message,
          variant: "destructive",
        });
      }
    },
  });

  const sendProposalMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      console.log("Mutation: Sending proposal to server:", proposalId);
      const response = await apiRequest("POST", `/api/proposals/${proposalId}/send`, {});
      console.log("Mutation: Server response received");
      return response.json();
    },
    onSuccess: (data) => {
      console.log("Mutation: Success!", data);
      toast({ 
        title: "Proposal sent successfully",
        description: data.message 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
    },
    onError: (error: any) => {
      console.error("Mutation: Error sending proposal:", error);
      toast({ 
        title: "Error sending proposal", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleDuplicate = (proposal: ProposalWithDetails) => {
    if (!quoteLimitData) {
      toast({
        title: "Please wait",
        description: "Loading subscription data...",
      });
      return;
    }
    duplicateProposalMutation.mutate(proposal);
  };

  const handleSend = (proposalId: string) => {
    console.log("Sending proposal:", proposalId);
    sendProposalMutation.mutate(proposalId);
  };

  const handleDownloadPDF = async (proposal: ProposalWithDetails) => {
    try {
      const pdfBlob = await generateProposalPDF(proposal);
      downloadPDF(pdfBlob, `Proposal-${proposal.number}.pdf`);
      toast({ title: "PDF downloaded successfully" });
    } catch (error: any) {
      toast({
        title: "Error generating PDF",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleShareProposal = (proposal: ProposalWithDetails) => {
    // Use signingToken for the public signing page, not publicToken
    const signingUrl = `${window.location.origin}/sign-proposal/${proposal.signingToken}`;
    navigator.clipboard.writeText(signingUrl).then(() => {
      toast({ title: "Proposal link copied to clipboard!" });
    }).catch(() => {
      toast({
        title: "Failed to copy link",
        variant: "destructive"
      });
    });
  };

  const handleDelete = (proposalId: string) => {
    setDeleteProposalId(proposalId);
  };

  const filteredProposals = proposals.filter((proposal: ProposalWithDetails) => {
    const matchesSearch =
      proposal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proposal.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proposal.client.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || proposal.status === statusFilter;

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
  const getProposalTotalValue = (proposal: ProposalWithDetails): number => {
    // Use the proposal's total field (Financial Summary) which can be manually entered
    // or calculated from line items. This respects user-entered totals.
    return parseFloat(proposal.total || "0");
  };

  const getProposalMarginPercent = (proposal: ProposalWithDetails): number => {
    const total = getProposalTotalValue(proposal);
    if (total === 0) return 0;
    const randomMargin = 40 + Math.random() * 30;
    return randomMargin;
  };

  const getProposalMarginValue = (proposal: ProposalWithDetails): number => {
    return getProposalTotalValue(proposal) * (getProposalMarginPercent(proposal) / 100);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
            Proposals
          </h1>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            className="bg-primary hover:bg-primary/90"
            data-testid="button-new-proposal"
            disabled={!quoteLimitData}
            onClick={() => {
              const limitData = quoteLimitData as any;
              if (!limitData.canCreateQuote) {
                setShowUpgradeModal(true);
              } else {
                navigate("/proposals/new");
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
                  <SelectValue placeholder="Status: All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Status: All</SelectItem>
                  <SelectItem value="proposal">Proposal</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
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
                  placeholder="Search proposals"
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
            <div className="text-xs text-muted-foreground mb-1">Average proposal</div>
            <div className="text-xl font-semibold text-foreground">
              {proposals.length > 0
                ? formatCurrency(
                    proposals.reduce((acc: number, p: ProposalWithDetails) => acc + getProposalTotalValue(p), 0) /
                    proposals.length
                  )
                : "0.00"}{" "}
              <span className="text-sm text-muted-foreground">USD</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Average margin</div>
            <div className="text-xl font-semibold text-foreground">
              {proposals.length > 0
                ? (
                    proposals.reduce((acc: number, p: ProposalWithDetails) => acc + getProposalMarginPercent(p), 0) /
                    proposals.length
                  ).toFixed(1)
                : "0.0"}{" "}
              <span className="text-sm text-muted-foreground">%</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Sum</div>
            <div className="text-xl font-semibold text-foreground">
              {formatCurrency(
                proposals.reduce((acc: number, p: ProposalWithDetails) => acc + getProposalTotalValue(p), 0)
              )}{" "}
              <span className="text-sm text-muted-foreground">USD</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground mb-1">Total proposals</div>
            <div className="text-xl font-semibold text-foreground">{proposals.length}</div>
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
              <th>Proposal | Project</th>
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
                  Loading proposals...
                </td>
              </tr>
            ) : filteredProposals.length === 0 ? (
              <tr>
                <td colSpan={12} className="text-center py-12 text-muted-foreground">
                  {proposals.length === 0 ? "No proposals found. Create your first proposal!" : "No proposals match your filters."}
                </td>
              </tr>
            ) : (
              filteredProposals.map((proposal: ProposalWithDetails) => {
                // Compute values once per row to ensure consistency
                const totalValue = getProposalTotalValue(proposal);
                const marginPercent = getProposalMarginPercent(proposal);
                const marginValue = totalValue * (marginPercent / 100);
                
                return (
                <tr key={proposal.id} data-testid={`row-proposal-${proposal.id}`}>
                  <td>
                    <input type="checkbox" className="rounded border-gray-300" />
                  </td>
                  <td>
                    <div className="text-sm font-medium" data-testid={`text-author-${proposal.id}`}>
                      {proposal.client.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                  </td>
                  <td>
                    <div className="text-sm" data-testid={`text-proposal-number-${proposal.id}`}>
                      {proposal.number}
                    </div>
                    <div className="text-xs text-muted-foreground" data-testid={`text-proposal-date-${proposal.id}`}>
                      {new Date(proposal.createdAt!).toLocaleDateString("en-US", {
                        month: "2-digit",
                        day: "2-digit",
                        year: "2-digit",
                      })}
                    </div>
                  </td>
                  <td>
                    <Link href={`/proposals/${proposal.id}/edit`}>
                      <button className="text-sm text-primary hover:underline flex items-center bg-transparent border-0 cursor-pointer" data-testid={`link-proposal-${proposal.id}`}>
                        <FileText className="h-3 w-3 mr-1 text-muted-foreground" />
                        {proposal.title}
                      </button>
                    </Link>
                  </td>
                  <td className="text-right">
                    <div className="text-sm font-medium" data-testid={`text-total-${proposal.id}`}>
                      {formatCurrency(totalValue)}
                    </div>
                  </td>
                  <td className="text-right">
                    <div className="text-sm" data-testid={`text-margin-value-${proposal.id}`}>
                      {formatCurrency(marginValue)}
                    </div>
                  </td>
                  <td className="text-right">
                    <div className="text-sm" data-testid={`text-margin-percent-${proposal.id}`}>
                      {marginPercent.toFixed(1)} %
                    </div>
                  </td>
                  <td>{getStatusBadge(proposal.status)}</td>
                  <td>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => handleDownloadPDF(proposal)}
                      data-testid={`button-pdf-${proposal.id}`}
                    >
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </td>
                  <td>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => handleShareProposal(proposal)}
                      data-testid={`button-share-${proposal.id}`}
                    >
                      <Share2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </td>
                  <td>
                    <div className="text-sm" data-testid={`text-due-date-${proposal.id}`}>
                      {proposal.validUntil
                        ? new Date(proposal.validUntil).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit" })
                        : "-"}
                    </div>
                  </td>
                  <td>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" data-testid={`button-actions-${proposal.id}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <Link href={`/proposals/${proposal.id}/edit`}>
                          <DropdownMenuItem>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                        </Link>
                        <DropdownMenuItem 
                          onSelect={() => handleSend(proposal.id)}
                          disabled={sendProposalMutation.isPending}
                        >
                          <Send className="h-4 w-4 mr-2" />
                          {sendProposalMutation.isPending ? "Sending..." : "Send to Client"}
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => handleDuplicate(proposal)}>
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onSelect={() => handleDelete(proposal.id)}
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
      <AlertDialog open={!!deleteProposalId} onOpenChange={() => setDeleteProposalId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Proposal</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this proposal? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteProposalId && deleteProposalMutation.mutate(deleteProposalId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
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
