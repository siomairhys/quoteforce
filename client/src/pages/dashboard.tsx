import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Search, Edit2, Copy, Download, Share2, FileText, Users, Clock, CheckCircle, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Sidebar from "@/components/layout/sidebar";
import { QuoteWithDetails } from "@shared/schema";

export default function Dashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");

  const { data: quotesData, isLoading } = useQuery({
    queryKey: ["/api/quotes"],
  });

  const { data: clientsData } = useQuery({
    queryKey: ["/api/clients"],
  });

  const quotes = (quotesData as any)?.quotes || [];
  const clients = (clientsData as any)?.clients || [];

  // Filter quotes
  const filteredQuotes = quotes.filter((quote: QuoteWithDetails) => {
    const matchesSearch = quote.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quote.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quote.client.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || quote.status === statusFilter;
    const matchesClient = clientFilter === "all" || quote.clientId === clientFilter;
    
    return matchesSearch && matchesStatus && matchesClient;
  });

  // Calculate stats
  const stats = {
    totalQuotes: quotes.length,
    pendingQuotes: quotes.filter((q: QuoteWithDetails) => q.status === "pending").length,
    approvedQuotes: quotes.filter((q: QuoteWithDetails) => q.status === "approved").length,
    totalValue: quotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary" data-testid={`status-${status}`}>Draft</Badge>;
      case "pending":
        return <Badge className="bg-accent/10 text-accent hover:bg-accent/20" data-testid={`status-${status}`}>Pending</Badge>;
      case "approved":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200" data-testid={`status-${status}`}>Approved</Badge>;
      case "rejected":
        return <Badge variant="destructive" data-testid={`status-${status}`}>Rejected</Badge>;
      default:
        return <Badge variant="outline" data-testid={`status-${status}`}>{status}</Badge>;
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold" data-testid="page-title">Quotes</h2>
              <p className="text-sm text-muted-foreground" data-testid="page-description">
                Manage and create professional quotes for your clients
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="relative">
                <Input
                  type="search"
                  placeholder="Search quotes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64 pl-10"
                  data-testid="input-search"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              </div>
              <Link href="/quotes/new">
                <Button data-testid="button-new-quote">
                  <Plus className="mr-2 h-4 w-4" />
                  New Quote
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Quotes</p>
                    <p className="text-2xl font-bold" data-testid="stat-total-quotes">{stats.totalQuotes}</p>
                  </div>
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <FileText className="text-primary h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-2xl font-bold" data-testid="stat-pending-quotes">{stats.pendingQuotes}</p>
                  </div>
                  <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                    <Clock className="text-accent h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Approved</p>
                    <p className="text-2xl font-bold text-green-600" data-testid="stat-approved-quotes">{stats.approvedQuotes}</p>
                  </div>
                  <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                    <CheckCircle className="text-green-600 h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Value</p>
                    <p className="text-2xl font-bold" data-testid="stat-total-value">
                      ${stats.totalValue.toLocaleString()}
                    </p>
                  </div>
                  <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                    <DollarSign className="text-green-600 h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <div className="flex items-center space-x-4 mb-6">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48" data-testid="select-status-filter">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>

            <Select value={clientFilter} onValueChange={setClientFilter}>
              <SelectTrigger className="w-48" data-testid="select-client-filter">
                <SelectValue placeholder="All Clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Clients</SelectItem>
                {clients.map((client: any) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quotes Table */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-4 font-medium text-sm text-muted-foreground">Quote #</th>
                      <th className="text-left p-4 font-medium text-sm text-muted-foreground">Client</th>
                      <th className="text-left p-4 font-medium text-sm text-muted-foreground">Date</th>
                      <th className="text-left p-4 font-medium text-sm text-muted-foreground">Total</th>
                      <th className="text-left p-4 font-medium text-sm text-muted-foreground">Status</th>
                      <th className="text-left p-4 font-medium text-sm text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {isLoading ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          Loading quotes...
                        </td>
                      </tr>
                    ) : filteredQuotes.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          {quotes.length === 0 ? "No quotes found. Create your first quote!" : "No quotes match your filters."}
                        </td>
                      </tr>
                    ) : (
                      filteredQuotes.map((quote: QuoteWithDetails) => (
                        <tr key={quote.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-quote-${quote.id}`}>
                          <td className="p-4">
                            <div className="font-medium text-primary" data-testid={`text-quote-number-${quote.id}`}>
                              {quote.number}
                            </div>
                            <div className="text-xs text-muted-foreground" data-testid={`text-quote-title-${quote.id}`}>
                              {quote.title}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="font-medium" data-testid={`text-client-name-${quote.id}`}>
                              {quote.client.name}
                            </div>
                            <div className="text-sm text-muted-foreground" data-testid={`text-client-email-${quote.id}`}>
                              {quote.client.email}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="text-sm" data-testid={`text-quote-date-${quote.id}`}>
                              {new Date(quote.createdAt!).toLocaleDateString()}
                            </div>
                            <div className="text-xs text-muted-foreground" data-testid={`text-quote-valid-until-${quote.id}`}>
                              Valid until {quote.validUntil ? new Date(quote.validUntil).toLocaleDateString() : "N/A"}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="font-medium" data-testid={`text-quote-total-${quote.id}`}>
                              ${parseFloat(quote.total || "0").toFixed(2)}
                            </div>
                            <div className="text-xs text-muted-foreground" data-testid={`text-line-item-count-${quote.id}`}>
                              {quote.lineItems.length} line items
                            </div>
                          </td>
                          <td className="p-4">
                            {getStatusBadge(quote.status)}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <Link href={`/quotes/${quote.id}/edit`}>
                                <Button variant="ghost" size="sm" data-testid={`button-edit-quote-${quote.id}`}>
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </Link>
                              <Button variant="ghost" size="sm" data-testid={`button-duplicate-quote-${quote.id}`}>
                                <Copy className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" data-testid={`button-download-quote-${quote.id}`}>
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" data-testid={`button-share-quote-${quote.id}`}>
                                <Share2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
