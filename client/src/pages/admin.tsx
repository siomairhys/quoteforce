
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
  Shield,
  Key,
  Copy,
  CheckCircle2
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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  // Fetch API keys
  const { data: apiKeysData } = useQuery({
    queryKey: ["/api/api-keys"],
  });

  // Fetch master API keys
  const { data: masterKeysData, isLoading: masterKeysLoading } = useQuery({
    queryKey: ["/api/admin/master-api-keys"],
  });

  const allQuotes = (allQuotesData as any)?.quotes || [];
  const pricingRules = (pricingRulesData as any)?.rules || [];
  const allUsers = (usersData as any)?.users || [];
  const apiKeys = (apiKeysData as any)?.apiKeys || [];
  const primaryApiKey = apiKeys.find((key: any) => key.isActive) || apiKeys[0];
  const masterKeys = (masterKeysData as any)?.masterKeys || [];

  const obscureKey = (key: string) => {
    if (!key) return "";
    const prefix = key.substring(0, 7);
    const suffix = key.substring(key.length - 4);
    return `${prefix}${"•".repeat(32)}${suffix}`;
  };

  const copyToClipboard = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    toast({ title: "API Key copied to clipboard" });
    setTimeout(() => setCopiedKey(null), 2000);
  };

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

  // Create master API key mutation
  const createMasterKeyMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest("POST", "/api/admin/master-api-keys", { name });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Master API key created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master-api-keys"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating master API key", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Toggle master API key mutation
  const toggleMasterKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      const response = await apiRequest("PUT", `/api/admin/master-api-keys/${keyId}/toggle`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Master API key status updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master-api-keys"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating master API key", 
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
    if (location === '/admin/api-keys') return 'api-keys';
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
                                className="border-primary text-primary hover:bg-primary hover:text-white"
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
                  {allUsers.map((userItem: any) => (
                    <TableRow key={userItem.id}>
                      <TableCell className="font-medium text-foreground">{userItem.username}</TableCell>
                      <TableCell className="text-muted-foreground">{userItem.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={userItem.role === 'admin' ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-primary/10 text-primary border-primary/20'}>
                          {userItem.role.charAt(0).toUpperCase() + userItem.role.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{new Date(userItem.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit User - {userItem.username}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label>Username</Label>
                                <Input defaultValue={userItem.username} disabled />
                              </div>
                              <div className="space-y-2">
                                <Label>Email</Label>
                                <Input defaultValue={userItem.email} disabled />
                              </div>
                              <div className="space-y-2">
                                <Label>Role</Label>
                                <Select defaultValue={userItem.role}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="flex items-center justify-between pt-2">
                                <div className="space-y-0.5">
                                  <Label>Account Status</Label>
                                  <p className="text-sm text-muted-foreground">
                                    Enable or disable user access
                                  </p>
                                </div>
                                <Switch defaultChecked />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <Button variant="outline">Cancel</Button>
                              <Button>Save Changes</Button>
                            </div>
                          </DialogContent>
                        </Dialog>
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
        <div className="space-y-6">
          {/* Pricing Rules Management */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-foreground">Pricing Rules</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Configure automated pricing rules and markup formulas
                  </CardDescription>
                </div>
                <Dialog open={isEditingRule} onOpenChange={setIsEditingRule}>
                  <DialogTrigger asChild>
                    <Button 
                      onClick={() => {
                        setSelectedRule(null);
                        setIsEditingRule(true);
                      }}
                      className="bg-primary hover:bg-primary/90 text-white"
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      New Pricing Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>
                        {selectedRule ? 'Edit Pricing Rule' : 'Create New Pricing Rule'}
                      </DialogTitle>
                    </DialogHeader>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const ruleData = {
                          id: selectedRule?.id,
                          name: formData.get('name') as string,
                          category: formData.get('category') as string,
                          basePrice: formData.get('basePrice') as string,
                          markup: formData.get('markup') as string,
                          isActive: formData.get('isActive') === 'on',
                        };
                        savePricingRuleMutation.mutate(ruleData);
                      }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Rule Name</Label>
                          <Input
                            id="name"
                            name="name"
                            defaultValue={selectedRule?.name || ''}
                            placeholder="e.g., Standard Labor Rate"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="category">Category</Label>
                          <Select
                            name="category"
                            defaultValue={selectedRule?.category || 'labor'}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="labor">Labor</SelectItem>
                              <SelectItem value="materials">Materials</SelectItem>
                              <SelectItem value="equipment">Equipment</SelectItem>
                              <SelectItem value="service">Service</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="basePrice">Base Price ($)</Label>
                          <Input
                            id="basePrice"
                            name="basePrice"
                            type="number"
                            step="0.01"
                            defaultValue={selectedRule?.basePrice || '0'}
                            placeholder="0.00"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="markup">Markup (%)</Label>
                          <Input
                            id="markup"
                            name="markup"
                            type="number"
                            step="0.01"
                            defaultValue={selectedRule?.markup || '0'}
                            placeholder="0.00"
                            required
                          />
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="isActive"
                          name="isActive"
                          defaultChecked={selectedRule?.isActive !== false}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        <Label htmlFor="isActive" className="font-normal">
                          Active (rule will be applied to quotes)
                        </Label>
                      </div>

                      <div className="flex justify-end gap-2 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setIsEditingRule(false);
                            setSelectedRule(null);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={savePricingRuleMutation.isPending}
                          className="bg-primary hover:bg-primary/90"
                        >
                          {savePricingRuleMutation.isPending ? 'Saving...' : 'Save Rule'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {rulesLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading pricing rules...</div>
              ) : pricingRules.length === 0 ? (
                <div className="text-center py-12">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No pricing rules yet</h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Create your first pricing rule to automate quote calculations
                  </p>
                  <Button
                    onClick={() => {
                      setSelectedRule(null);
                      setIsEditingRule(true);
                    }}
                    className="bg-primary hover:bg-primary/90 text-white"
                  >
                    Create First Rule
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-muted-foreground">Rule Name</TableHead>
                      <TableHead className="text-muted-foreground">Category</TableHead>
                      <TableHead className="text-muted-foreground">Base Price</TableHead>
                      <TableHead className="text-muted-foreground">Markup</TableHead>
                      <TableHead className="text-muted-foreground">Final Price</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead className="text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pricingRules.map((rule: any) => {
                      const basePrice = parseFloat(rule.basePrice || '0');
                      const markup = parseFloat(rule.markup || '0');
                      const finalPrice = basePrice * (1 + markup / 100);
                      
                      return (
                        <TableRow key={rule.id}>
                          <TableCell className="font-medium text-foreground">{rule.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {rule.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{formatCurrency(basePrice)}</TableCell>
                          <TableCell className="text-muted-foreground">{markup}%</TableCell>
                          <TableCell className="font-medium text-green-600">{formatCurrency(finalPrice)}</TableCell>
                          <TableCell>
                            {rule.isActive ? (
                              <Badge className="bg-green-100 text-green-800 border-green-300">Active</Badge>
                            ) : (
                              <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-300">Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedRule(rule);
                                  setIsEditingRule(true);
                                }}
                                className="border-primary text-primary hover:bg-primary hover:text-white"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Pricing Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Rules</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{pricingRules.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {pricingRules.filter((r: any) => r.isActive).length} active
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Markup</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  {pricingRules.length > 0
                    ? (pricingRules.reduce((sum: number, r: any) => sum + parseFloat(r.markup || '0'), 0) / pricingRules.length).toFixed(1)
                    : '0'}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">Across all rules</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Categories</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  {new Set(pricingRules.map((r: any) => r.category)).size}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Unique categories</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {currentSection === 'api-keys' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">Master API Keys</CardTitle>
            <CardDescription className="text-muted-foreground">
              Manage master API keys for external integrations that bypass user-specific filtering
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">
                  Master API keys provide full access to all quotes from all users via external API endpoints.
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-primary/90" data-testid="button-create-master-key">
                      <Key className="h-4 w-4 mr-2" />
                      Create Master Key
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Master API Key</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="key-name">Key Name</Label>
                        <Input
                          id="key-name"
                          placeholder="e.g., Production Master Key"
                          data-testid="input-master-key-name"
                        />
                      </div>
                      <Button
                        onClick={() => {
                          const nameInput = document.getElementById('key-name') as HTMLInputElement;
                          if (nameInput?.value) {
                            createMasterKeyMutation.mutate(nameInput.value);
                            nameInput.value = '';
                          }
                        }}
                        disabled={createMasterKeyMutation.isPending}
                        className="w-full bg-primary hover:bg-primary/90"
                        data-testid="button-submit-master-key"
                      >
                        {createMasterKeyMutation.isPending ? 'Creating...' : 'Create Key'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {masterKeysLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading master keys...</div>
              ) : masterKeys.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No master API keys found. Create one to get started.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-muted-foreground">Name</TableHead>
                      <TableHead className="text-muted-foreground">API Key</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead className="text-muted-foreground">Created</TableHead>
                      <TableHead className="text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {masterKeys.map((key: any) => (
                      <TableRow key={key.id}>
                        <TableCell className="font-medium text-foreground" data-testid={`text-key-name-${key.id}`}>
                          {key.name}
                        </TableCell>
                        <TableCell className="font-mono text-sm" data-testid={`text-key-value-${key.id}`}>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">{obscureKey(key.key)}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(key.key)}
                              className="h-8 w-8 p-0 hover:bg-primary/10"
                              data-testid={`button-copy-key-${key.id}`}
                            >
                              {copiedKey === key.key ? (
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4 text-primary" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell data-testid={`text-key-status-${key.id}`}>
                          <Badge
                            variant="outline"
                            className={key.isActive ? 'bg-green-100 text-green-800 border-green-300' : 'bg-gray-100 text-gray-800 border-gray-300'}
                          >
                            {key.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground" data-testid={`text-key-created-${key.id}`}>
                          {new Date(key.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleMasterKeyMutation.mutate(key.id)}
                            disabled={toggleMasterKeyMutation.isPending}
                            className={key.isActive ? 'border-red-600 text-red-600 hover:bg-red-600 hover:text-white' : 'border-green-600 text-green-600 hover:bg-green-600 hover:text-white'}
                            data-testid={`button-toggle-key-${key.id}`}
                          >
                            {key.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'settings' && (
        <div className="space-y-6">
          {/* General Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">General Settings</CardTitle>
              <CardDescription className="text-muted-foreground">
                Configure system-wide preferences and defaults
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="default-currency">Default Currency</Label>
                  <Select defaultValue="usd">
                    <SelectTrigger id="default-currency">
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="usd">USD ($)</SelectItem>
                      <SelectItem value="eur">EUR (€)</SelectItem>
                      <SelectItem value="gbp">GBP (£)</SelectItem>
                      <SelectItem value="cad">CAD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="default-tax-rate">Default Tax Rate (%)</Label>
                  <Input
                    id="default-tax-rate"
                    type="number"
                    step="0.01"
                    defaultValue="0"
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quote-validity">Quote Validity (days)</Label>
                  <Input
                    id="quote-validity"
                    type="number"
                    defaultValue="30"
                    placeholder="30"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quote-prefix">Quote Number Prefix</Label>
                  <Input
                    id="quote-prefix"
                    defaultValue="Q-"
                    placeholder="Q-"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  Save General Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Email Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Email Settings</CardTitle>
              <CardDescription className="text-muted-foreground">
                Configure email notifications and templates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Quote Approval Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Send email when quotes are approved
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Quote Rejection Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Send email when quotes are rejected
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>New Quote Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Notify admins when new quotes are submitted
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-email">Admin Email</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="admin@example.com"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  Save Email Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Security Settings</CardTitle>
              <CardDescription className="text-muted-foreground">
                Manage authentication and access control
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Require Strong Passwords</Label>
                    <p className="text-sm text-muted-foreground">
                      Enforce minimum 8 characters with mixed case and numbers
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">
                      Require 2FA for admin accounts
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
                  <Input
                    id="session-timeout"
                    type="number"
                    defaultValue="60"
                    placeholder="60"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max-login-attempts">Max Login Attempts</Label>
                  <Input
                    id="max-login-attempts"
                    type="number"
                    defaultValue="5"
                    placeholder="5"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  Save Security Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Backup & Maintenance */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Backup & Maintenance</CardTitle>
              <CardDescription className="text-muted-foreground">
                System backup and maintenance operations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Automatic Backups</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable automated daily backups
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="backup-retention">Backup Retention (days)</Label>
                  <Input
                    id="backup-retention"
                    type="number"
                    defaultValue="30"
                    placeholder="30"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-white">
                    Create Backup Now
                  </Button>
                  <Button variant="outline" className="border-gray-600 text-gray-600 hover:bg-gray-600 hover:text-white">
                    View Backup History
                  </Button>
                </div>
              </div>

              <div className="border-t pt-6">
                <div className="space-y-2 mb-4">
                  <Label className="text-red-600">Danger Zone</Label>
                  <p className="text-sm text-muted-foreground">
                    These actions are irreversible and should be used with caution
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white">
                    Clear Cache
                  </Button>
                  <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white">
                    Reset System
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Integration */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">API Integration</CardTitle>
              <CardDescription className="text-muted-foreground">
                Manage your API keys for CRM integration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  You can view and manage your API keys from the API Settings page. API keys are used to integrate QuoteForce with your CRM or other systems.
                </p>
                {primaryApiKey ? (
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{primaryApiKey.name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <code className="flex-1 text-sm bg-muted px-3 py-2 rounded font-mono">
                        {obscureKey(primaryApiKey.key)}
                      </code>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(primaryApiKey.key)}
                      >
                        {copiedKey === primaryApiKey.key ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <a
                      href="/api-settings"
                      className="text-sm text-primary hover:underline inline-flex items-center"
                    >
                      Manage all API keys →
                    </a>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No API keys available. <a href="/api-settings" className="text-primary hover:underline">Create one</a>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* System Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">System Information</CardTitle>
              <CardDescription className="text-muted-foreground">
                View system status and version details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Version</Label>
                  <p className="font-medium">1.0.0</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Database</Label>
                  <p className="font-medium">PostgreSQL 14.5</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Environment</Label>
                  <p className="font-medium">Production</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Uptime</Label>
                  <p className="font-medium">7 days, 14 hours</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Total Users</Label>
                  <p className="font-medium">{allUsers.length}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Total Quotes</Label>
                  <p className="font-medium">{allQuotes.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
