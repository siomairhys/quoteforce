
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { 
  Users, 
  FileText, 
  Settings, 
  TrendingUp, 
  CheckCircle, 
  XCircle, 
  Clock,
  Edit,
  Send,
  Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ResponsiveLayout from "@/components/layout/responsive-layout";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { QuoteWithDetails } from "@shared/schema";

interface PricingRule {
  id: string;
  name: string;
  category: string;
  basePrice: number;
  markup: number;
  isActive: boolean;
}

export default function AdminPanel() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedQuote, setSelectedQuote] = useState<QuoteWithDetails | null>(null);
  const [isEditingRule, setIsEditingRule] = useState(false);
  const [selectedRule, setSelectedRule] = useState<PricingRule | null>(null);

  // Check if current user is admin
  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;
  
  if (!user || user.role !== "admin") {
    return (
      <ResponsiveLayout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
            <p className="text-gray-600 mb-6">You don't have permission to access the admin panel.</p>
            <Button onClick={() => navigate("/dashboard")}>
              Return to Dashboard
            </Button>
          </div>
        </div>
      </ResponsiveLayout>
    );
  }

  // Fetch all quotes for admin overview
  const { data: allQuotesData, isLoading: quotesLoading } = useQuery({
    queryKey: ["/api/admin/quotes"],
  });

  // Fetch pricing rules
  const { data: pricingRulesData, isLoading: rulesLoading } = useQuery({
    queryKey: ["/api/admin/pricing-rules"],
  });

  const allQuotes = (allQuotesData as any)?.quotes || [];
  const pricingRules = (pricingRulesData as any)?.rules || [];

  // Update quote status mutation
  const updateQuoteStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/admin/quotes/${quoteId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Quote status updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/quotes"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating quote status", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Create/Update pricing rule mutation
  const savePricingRuleMutation = useMutation({
    mutationFn: async (rule: Partial<PricingRule>) => {
      const method = rule.id ? "PUT" : "POST";
      const url = rule.id ? `/api/admin/pricing-rules/${rule.id}` : "/api/admin/pricing-rules";
      const response = await apiRequest(method, url, rule);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Pricing rule saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pricing-rules"] });
      setIsEditingRule(false);
      setSelectedRule(null);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error saving pricing rule", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleStatusUpdate = (quoteId: string, status: string) => {
    updateQuoteStatusMutation.mutate({ quoteId, status });
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: "secondary",
      pending: "default",
      approved: "default",
      rejected: "destructive"
    } as const;

    const colors = {
      draft: "text-gray-600",
      pending: "text-yellow-600",
      approved: "text-green-600", 
      rejected: "text-red-600"
    };

    return (
      <Badge variant={variants[status as keyof typeof variants]} className={colors[status as keyof typeof colors]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(parseFloat(amount.toString()));
  };

  return (
    <ResponsiveLayout>
      <div className="flex-1 p-6 space-y-6">
        {/* Header */}
        <div className="border-b border-gray-200 pb-6">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-gray-600 mt-2">Manage quotation requests, pricing rules, and system settings</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Quotes</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allQuotes.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {allQuotes.filter((q: any) => q.status === 'pending').length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {allQuotes.filter((q: any) => q.status === 'approved').length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenue</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(
                  allQuotes
                    .filter((q: any) => q.status === 'approved')
                    .reduce((sum: number, q: any) => sum + parseFloat(q.total || '0'), 0)
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="quotes" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="quotes">Quotation Requests</TabsTrigger>
            <TabsTrigger value="pricing">Pricing Rules</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Quotes Management */}
          <TabsContent value="quotes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Manage Quotation Requests</CardTitle>
                <CardDescription>
                  Review, approve, and manage all quotation requests in the system
                </CardDescription>
              </CardHeader>
              <CardContent>
                {quotesLoading ? (
                  <div className="text-center py-8">Loading quotes...</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Quote #</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allQuotes.map((quote: any) => (
                        <TableRow key={quote.id}>
                          <TableCell className="font-medium">{quote.number}</TableCell>
                          <TableCell>{quote.client?.name}</TableCell>
                          <TableCell>{quote.title}</TableCell>
                          <TableCell>{formatCurrency(quote.total || 0)}</TableCell>
                          <TableCell>{getStatusBadge(quote.status)}</TableCell>
                          <TableCell>{new Date(quote.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => setSelectedQuote(quote)}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl">
                                  <DialogHeader>
                                    <DialogTitle>Quote Details - {selectedQuote?.number}</DialogTitle>
                                  </DialogHeader>
                                  {selectedQuote && (
                                    <div className="space-y-4">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <Label>Client</Label>
                                          <p className="text-sm">{selectedQuote.client?.name}</p>
                                        </div>
                                        <div>
                                          <Label>Amount</Label>
                                          <p className="text-sm">{formatCurrency(selectedQuote.total || 0)}</p>
                                        </div>
                                      </div>
                                      <div>
                                        <Label>Description</Label>
                                        <p className="text-sm">{selectedQuote.description}</p>
                                      </div>
                                      <div className="flex gap-2">
                                        <Button 
                                          size="sm"
                                          onClick={() => handleStatusUpdate(selectedQuote.id, 'approved')}
                                          disabled={selectedQuote.status === 'approved'}
                                        >
                                          <CheckCircle className="h-4 w-4 mr-2" />
                                          Approve
                                        </Button>
                                        <Button 
                                          variant="destructive"
                                          size="sm"
                                          onClick={() => handleStatusUpdate(selectedQuote.id, 'rejected')}
                                          disabled={selectedQuote.status === 'rejected'}
                                        >
                                          <XCircle className="h-4 w-4 mr-2" />
                                          Reject
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </DialogContent>
                              </Dialog>
                              
                              {quote.status === 'pending' && (
                                <>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleStatusUpdate(quote.id, 'approved')}
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleStatusUpdate(quote.id, 'rejected')}
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pricing Rules */}
          <TabsContent value="pricing" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Pricing Rules & Formulas</CardTitle>
                  <CardDescription>
                    Configure automated pricing rules and markup formulas
                  </CardDescription>
                </div>
                <Dialog open={isEditingRule} onOpenChange={setIsEditingRule}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setSelectedRule(null)}>
                      Add New Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>
                        {selectedRule ? "Edit Pricing Rule" : "Add New Pricing Rule"}
                      </DialogTitle>
                    </DialogHeader>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.target as HTMLFormElement);
                      savePricingRuleMutation.mutate({
                        id: selectedRule?.id,
                        name: formData.get('name') as string,
                        category: formData.get('category') as string,
                        basePrice: parseFloat(formData.get('basePrice') as string),
                        markup: parseFloat(formData.get('markup') as string),
                        isActive: formData.get('isActive') === 'true'
                      });
                    }}>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="name">Rule Name</Label>
                          <Input 
                            id="name" 
                            name="name" 
                            defaultValue={selectedRule?.name}
                            required 
                          />
                        </div>
                        <div>
                          <Label htmlFor="category">Category</Label>
                          <Input 
                            id="category" 
                            name="category" 
                            defaultValue={selectedRule?.category}
                            required 
                          />
                        </div>
                        <div>
                          <Label htmlFor="basePrice">Base Price ($)</Label>
                          <Input 
                            id="basePrice" 
                            name="basePrice" 
                            type="number" 
                            step="0.01"
                            defaultValue={selectedRule?.basePrice}
                            required 
                          />
                        </div>
                        <div>
                          <Label htmlFor="markup">Markup (%)</Label>
                          <Input 
                            id="markup" 
                            name="markup" 
                            type="number" 
                            step="0.01"
                            defaultValue={selectedRule?.markup}
                            required 
                          />
                        </div>
                        <div>
                          <Label htmlFor="isActive">Status</Label>
                          <Select name="isActive" defaultValue={selectedRule?.isActive ? 'true' : 'false'}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="true">Active</SelectItem>
                              <SelectItem value="false">Inactive</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button type="submit" className="w-full">
                          Save Rule
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {rulesLoading ? (
                  <div className="text-center py-8">Loading pricing rules...</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rule Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Base Price</TableHead>
                        <TableHead>Markup</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pricingRules.map((rule: PricingRule) => (
                        <TableRow key={rule.id}>
                          <TableCell className="font-medium">{rule.name}</TableCell>
                          <TableCell>{rule.category}</TableCell>
                          <TableCell>{formatCurrency(rule.basePrice)}</TableCell>
                          <TableCell>{rule.markup}%</TableCell>
                          <TableCell>
                            <Badge variant={rule.isActive ? "default" : "secondary"}>
                              {rule.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => {
                                setSelectedRule(rule);
                                setIsEditingRule(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Settings</CardTitle>
                <CardDescription>
                  Configure system-wide settings and preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium">Quote Settings</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <Label>Default Tax Rate (%)</Label>
                        <Input type="number" defaultValue="8.5" step="0.01" />
                      </div>
                      <div>
                        <Label>Default Valid Until (days)</Label>
                        <Input type="number" defaultValue="30" />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium">Email Templates</h3>
                    <div className="space-y-4 mt-4">
                      <div>
                        <Label>Quote Approval Email</Label>
                        <Textarea 
                          placeholder="Email template for approved quotes..."
                          className="mt-2"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <Button>Save Settings</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ResponsiveLayout>
  );
}
