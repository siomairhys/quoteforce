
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
  Eye,
  BarChart3,
  Shield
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
  const [location] = useLocation();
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
      <div className="flex-1 flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <Shield className="h-16 w-16 text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">You don't have permission to access the admin panel.</p>
          <Button 
            onClick={() => window.location.href = "/"}
            className="bg-primary hover:bg-primary/90"
          >
            Return to Home
          </Button>
        </div>
      </div>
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

  // Fetch all users
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
  });

  const allQuotes = (allQuotesData as any)?.quotes || [];
  const pricingRules = (pricingRulesData as any)?.rules || [];
  const allUsers = (usersData as any)?.users || [];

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
    const statusConfig = {
      draft: {
        className: "bg-gray-100 text-gray-800 border-gray-300"
      },
      pending: {
        className: "bg-yellow-100 text-yellow-800 border-yellow-300"
      },
      approved: {
        className: "bg-green-100 text-green-800 border-green-300"
      },
      rejected: {
        className: "bg-red-100 text-red-800 border-red-300"
      }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || {
      className: "bg-gray-100 text-gray-800 border-gray-300"
    };

    return (
      <Badge variant="outline" className={config.className}>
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

  // Determine which section to show based on the current path
  const getCurrentSection = () => {
    if (location === '/admin/quotes') return 'quotes';
    if (location === '/admin/users') return 'users';
    if (location === '/admin/pricing') return 'pricing';
    if (location === '/admin/settings') return 'settings';
    return 'overview';
  };

  const currentSection = getCurrentSection();

  return (
    <div className="flex-1 p-6 space-y-6 bg-background min-h-screen">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <div className="flex items-center space-x-3">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">System Administration</h1>
            <p className="text-muted-foreground mt-2">Manage quotes, users, pricing, and system settings</p>
          </div>
        </div>
      </div>

      {/* Overview Section */}
      {currentSection === 'overview' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Quotes</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{allQuotes.length}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Pending Approval</CardTitle>
                <Clock className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-600">
                  {allQuotes.filter((q: any) => q.status === 'pending').length}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {allQuotes.filter((q: any) => q.status === 'approved').length}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  {formatCurrency(
                    allQuotes
                      .filter((q: any) => q.status === 'approved')
                      .reduce((sum: number, q: any) => sum + parseFloat(q.total || '0'), 0)
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Recent Quote Activity</CardTitle>
              <CardDescription className="text-muted-foreground">
                Latest quote submissions and status changes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {quotesLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading quotes...</div>
              ) : allQuotes.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No quotes available</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-muted-foreground">Quote #</TableHead>
                      <TableHead className="text-muted-foreground">Client</TableHead>
                      <TableHead className="text-muted-foreground">Amount</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead className="text-muted-foreground">Created</TableHead>
                      <TableHead className="text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...allQuotes]
                      .sort((a: any, b: any) => {
                        const dateA = new Date(a.updatedAt || a.createdAt).getTime();
                        const dateB = new Date(b.updatedAt || b.createdAt).getTime();
                        return dateB - dateA;
                      })
                      .slice(0, 5)
                      .map((quote: any) => (
                        <TableRow key={quote.id}>
                          <TableCell className="font-medium text-foreground">{quote.number}</TableCell>
                          <TableCell className="text-muted-foreground">{quote.client?.name || 'N/A'}</TableCell>
                          <TableCell className="text-muted-foreground">{formatCurrency(quote.total || 0)}</TableCell>
                          <TableCell>{getStatusBadge(quote.status)}</TableCell>
                          <TableCell className="text-muted-foreground">{new Date(quote.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {quote.status === 'pending' && (
                                <>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleStatusUpdate(quote.id, 'approved')}
                                    className="border-green-600 text-green-600 hover:bg-green-600 hover:text-white"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => handleStatusUpdate(quote.id, 'rejected')}
                                    className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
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
        </div>
      )}

      {/* Other sections would be shown based on currentSection */}
      {currentSection === 'quotes' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">All Quote Requests</CardTitle>
            <CardDescription className="text-muted-foreground">
              Manage and review all quote requests in the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            {quotesLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading quotes...</div>
            ) : allQuotes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No quotes found in the system</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-muted-foreground">Quote #</TableHead>
                    <TableHead className="text-muted-foreground">Client</TableHead>
                    <TableHead className="text-muted-foreground">Amount</TableHead>
                    <TableHead className="text-muted-foreground">Status</TableHead>
                    <TableHead className="text-muted-foreground">Created</TableHead>
                    <TableHead className="text-muted-foreground">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allQuotes.map((quote: any) => (
                    <TableRow key={quote.id}>
                      <TableCell className="font-medium text-foreground">{quote.number}</TableCell>
                      <TableCell className="text-muted-foreground">{quote.client?.name}</TableCell>
                      <TableCell className="text-muted-foreground">{formatCurrency(quote.total || 0)}</TableCell>
                      <TableCell>{getStatusBadge(quote.status)}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(quote.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setSelectedQuote(quote)}
                                className="border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Quote Details - {quote.number}</DialogTitle>
                              </DialogHeader>
                              {selectedQuote && selectedQuote.id === quote.id && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label className="text-muted-foreground">Client</Label>
                                      <p className="font-medium">{quote.client?.name}</p>
                                    </div>
                                    <div>
                                      <Label className="text-muted-foreground">Email</Label>
                                      <p className="font-medium">{quote.client?.email}</p>
                                    </div>
                                    <div>
                                      <Label className="text-muted-foreground">Total Amount</Label>
                                      <p className="font-medium">{formatCurrency(quote.total || 0)}</p>
                                    </div>
                                    <div>
                                      <Label className="text-muted-foreground">Status</Label>
                                      <div>{getStatusBadge(quote.status)}</div>
                                    </div>
                                  </div>
                                  
                                  <div>
                                    <Label className="text-muted-foreground">Line Items</Label>
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Description</TableHead>
                                          <TableHead className="text-right">Qty</TableHead>
                                          <TableHead className="text-right">Unit Price</TableHead>
                                          <TableHead className="text-right">Total</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {quote.lineItems?.map((item: any) => (
                                          <TableRow key={item.id}>
                                            <TableCell>{item.description}</TableCell>
                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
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
                                disabled={updateQuoteStatusMutation.isPending}
                                className="border-green-600 text-green-600 hover:bg-green-600 hover:text-white"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleStatusUpdate(quote.id, 'rejected')}
                                disabled={updateQuoteStatusMutation.isPending}
                                className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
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
      )}

      {currentSection === 'users' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">User Management</CardTitle>
            <CardDescription className="text-muted-foreground">
              Manage user accounts and permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading users...</div>
            ) : allUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No users found in the system</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-muted-foreground">Username</TableHead>
                    <TableHead className="text-muted-foreground">Email</TableHead>
                    <TableHead className="text-muted-foreground">Role</TableHead>
                    <TableHead className="text-muted-foreground">Created</TableHead>
                    <TableHead className="text-muted-foreground">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allUsers.map((user: any) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-foreground">{user.username}</TableCell>
                      <TableCell className="text-muted-foreground">{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={user.role === 'admin' ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-blue-100 text-blue-800 border-blue-300'}>
                          {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{new Date(user.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {currentSection === 'pricing' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">Pricing Rules</CardTitle>
            <CardDescription className="text-muted-foreground">
              Configure automated pricing rules and markup formulas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-muted-foreground">
              Pricing rules interface would go here
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'settings' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">System Settings</CardTitle>
            <CardDescription className="text-muted-foreground">
              Configure system-wide settings and preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-muted-foreground">
              System settings interface would go here
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
