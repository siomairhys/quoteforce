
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
  Database,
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
      <div className="flex-1 flex items-center justify-center min-h-screen bg-gray-800">
        <div className="text-center">
          <Shield className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-4">Access Denied</h1>
          <p className="text-gray-400 mb-6">You don't have permission to access the admin panel.</p>
          <Button 
            onClick={() => window.location.href = "/"}
            className="bg-red-600 hover:bg-red-700"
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
      draft: "text-gray-400",
      pending: "text-yellow-400",
      approved: "text-green-400", 
      rejected: "text-red-400"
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

  // Determine which section to show based on the current path
  const getCurrentSection = () => {
    if (location === '/admin/quotes') return 'quotes';
    if (location === '/admin/users') return 'users';
    if (location === '/admin/pricing') return 'pricing';
    if (location === '/admin/settings') return 'settings';
    if (location === '/admin/database') return 'database';
    return 'overview';
  };

  const currentSection = getCurrentSection();

  return (
    <div className="flex-1 p-6 space-y-6 bg-gray-800 min-h-screen">
      {/* Header */}
      <div className="border-b border-gray-700 pb-6">
        <div className="flex items-center space-x-3">
          <Shield className="h-8 w-8 text-red-500" />
          <div>
            <h1 className="text-3xl font-bold text-white">System Administration</h1>
            <p className="text-gray-400 mt-2">Manage quotes, users, pricing, and system settings</p>
          </div>
        </div>
      </div>

      {/* Overview Section */}
      {currentSection === 'overview' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Total Quotes</CardTitle>
                <FileText className="h-4 w-4 text-gray-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">{allQuotes.length}</div>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Pending Approval</CardTitle>
                <Clock className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-yellow-400">
                  {allQuotes.filter((q: any) => q.status === 'pending').length}
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Approved</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-400">
                  {allQuotes.filter((q: any) => q.status === 'approved').length}
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-300">Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-400">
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
          <Card className="bg-gray-900 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Recent Quote Activity</CardTitle>
              <CardDescription className="text-gray-400">
                Latest quote submissions and status changes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {quotesLoading ? (
                <div className="text-center py-8 text-gray-400">Loading quotes...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-700">
                      <TableHead className="text-gray-300">Quote #</TableHead>
                      <TableHead className="text-gray-300">Client</TableHead>
                      <TableHead className="text-gray-300">Amount</TableHead>
                      <TableHead className="text-gray-300">Status</TableHead>
                      <TableHead className="text-gray-300">Created</TableHead>
                      <TableHead className="text-gray-300">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allQuotes.slice(0, 5).map((quote: any) => (
                      <TableRow key={quote.id} className="border-gray-700">
                        <TableCell className="font-medium text-white">{quote.number}</TableCell>
                        <TableCell className="text-gray-300">{quote.client?.name}</TableCell>
                        <TableCell className="text-gray-300">{formatCurrency(quote.total || 0)}</TableCell>
                        <TableCell>{getStatusBadge(quote.status)}</TableCell>
                        <TableCell className="text-gray-300">{new Date(quote.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {quote.status === 'pending' && (
                              <>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleStatusUpdate(quote.id, 'approved')}
                                  className="border-green-600 text-green-400 hover:bg-green-600 hover:text-white"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleStatusUpdate(quote.id, 'rejected')}
                                  className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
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
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">All Quote Requests</CardTitle>
            <CardDescription className="text-gray-400">
              Manage and review all quote requests in the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-400">
              Quote management interface would go here
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'users' && (
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">User Management</CardTitle>
            <CardDescription className="text-gray-400">
              Manage user accounts and permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-400">
              User management interface would go here
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'pricing' && (
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Pricing Rules</CardTitle>
            <CardDescription className="text-gray-400">
              Configure automated pricing rules and markup formulas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-400">
              Pricing rules interface would go here
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'settings' && (
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">System Settings</CardTitle>
            <CardDescription className="text-gray-400">
              Configure system-wide settings and preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-400">
              System settings interface would go here
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'database' && (
        <Card className="bg-gray-900 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Database Management</CardTitle>
            <CardDescription className="text-gray-400">
              Database operations and maintenance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-400">
              Database management interface would go here
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
