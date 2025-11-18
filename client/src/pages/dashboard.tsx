
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, TrendingUp, FileText, Users, DollarSign, Calendar, ArrowUpRight, Eye, BarChart3, Clock, CheckCircle, AlertCircle, XCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QuoteWithDetails } from "@shared/schema";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Tooltip } from "recharts";

export default function Dashboard() {
  const { data: quotesData, isLoading } = useQuery({
    queryKey: ["/api/quotes"],
  });

  const { data: clientsData } = useQuery({
    queryKey: ["/api/clients"],
  });

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const quotes = (quotesData as any)?.quotes || [];
  const clients = (clientsData as any)?.clients || [];
  const user = (userData as any)?.user;

  // Memoized calculations to prevent re-computation on every render
  const { metrics, recentQuotes, monthlyData, statusData, approvedQuotes } = useMemo(() => {
    // Calculate dashboard metrics
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const thisMonthQuotes = quotes.filter((q: QuoteWithDetails) => {
      const quoteDate = new Date(q.createdAt!);
      return quoteDate.getMonth() === currentMonth && quoteDate.getFullYear() === currentYear;
    });
    
    const approvedQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "approved");
    const paidQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "paid");
    const pendingQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "pending");
    const draftQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "draft");
    const rejectedQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "rejected");
    
    const calculatedMetrics = {
      totalReceivables: paidQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      overdueAmount: 0, // Placeholder - would need due date logic
      thisMonthQuotes: thisMonthQuotes.length,
      thisMonthValue: thisMonthQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      pendingValue: pendingQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      totalClients: clients.length,
      totalQuotes: quotes.length,
      draftQuotes: draftQuotes.length,
      pendingQuotes: pendingQuotes.length,
      approvedQuotes: approvedQuotes.length,
      paidQuotes: paidQuotes.length,
      rejectedQuotes: rejectedQuotes.length,
    };
    
    // Recent activity (avoid mutation of query cache data)
    const calculatedRecentQuotes = [...quotes]
      .sort((a: QuoteWithDetails, b: QuoteWithDetails) => 
        new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, 5);
    
    // Chart data preparation
    const calculatedMonthlyData = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 0; i < 6; i++) {
      const month = new Date();
      month.setMonth(month.getMonth() - i);
      const monthIndex = month.getMonth();
      
      const monthQuotes = quotes.filter((q: QuoteWithDetails) => {
        const quoteDate = new Date(q.createdAt!);
        return quoteDate.getMonth() === monthIndex && quoteDate.getFullYear() === month.getFullYear();
      });
      
      const monthValue = monthQuotes.reduce((sum: number, q: QuoteWithDetails) => 
        sum + parseFloat(q.total || "0"), 0);
      
      calculatedMonthlyData.unshift({
        month: months[monthIndex],
        value: monthValue,
        count: monthQuotes.length
      });
    }
    
    // Status distribution for pie chart
    const calculatedStatusData = [
      { name: 'Paid', value: paidQuotes.length, color: '#059669' },
      { name: 'Approved', value: approvedQuotes.length, color: '#10B981' },
      { name: 'Pending', value: pendingQuotes.length, color: '#F59E0B' },
      { name: 'Draft', value: draftQuotes.length, color: '#6B7280' },
      { name: 'Rejected', value: rejectedQuotes.length, color: '#EF4444' }
    ].filter(item => item.value > 0);

    return {
      metrics: calculatedMetrics,
      recentQuotes: calculatedRecentQuotes,
      monthlyData: calculatedMonthlyData,
      statusData: calculatedStatusData,
      approvedQuotes
    };
  }, [quotes, clients]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid": return "text-emerald-700";
      case "approved": return "text-green-600";
      case "pending": return "text-yellow-600";
      case "rejected": return "text-red-600";
      default: return "text-gray-600";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "paid": return <DollarSign className="h-4 w-4 text-emerald-600" />;
      case "approved": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "pending": return <Clock className="h-4 w-4 text-yellow-500" />;
      case "rejected": return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const successRate = quotes.length > 0 ? Math.round((approvedQuotes.length / quotes.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome back, {user?.username || 'quote-user'}
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/quotes/new">
            <Button className="bg-primary hover:bg-primary/90" data-testid="button-new-quote">
              <Plus className="mr-2 h-4 w-4" />
              New Quote
            </Button>
          </Link>
          <Link href="/proposals/new">
            <Button className="bg-purple-600 hover:bg-purple-700" data-testid="button-new-proposal">
              <Plus className="mr-2 h-4 w-4" />
              New Proposal
            </Button>
          </Link>
        </div>
      </div>

      <div>
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Revenue</p>
                      <DollarSign className="h-4 w-4 text-muted-foreground/60" />
                    </div>
                    <p className="text-2xl font-medium text-foreground" data-testid="stat-total-receivables">
                      {formatCurrency(metrics.totalReceivables)}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +12% from last month
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Active Quotes</p>
                      <FileText className="h-4 w-4 text-muted-foreground/60" />
                    </div>
                    <p className="text-2xl font-medium text-foreground" data-testid="stat-total-quotes">
                      {metrics.totalQuotes}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      {metrics.thisMonthQuotes} this month
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Success Rate</p>
                      <BarChart3 className="h-4 w-4 text-muted-foreground/60" />
                    </div>
                    <p className="text-2xl font-medium text-foreground" data-testid="success-rate">
                      {successRate}%
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {metrics.approvedQuotes} approved
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Active Clients</p>
                      <Users className="h-4 w-4 text-muted-foreground/60" />
                    </div>
                    <p className="text-2xl font-medium text-foreground" data-testid="active-clients">
                      {metrics.totalClients}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center">
                      <Users className="h-3 w-3 mr-1" />
                      Growing network
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts and Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Monthly Performance Chart */}
              <Card className="lg:col-span-2 border border-border/60 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-medium text-foreground">Monthly Performance</CardTitle>
                  <p className="text-xs text-muted-foreground">Quote volume and value trends</p>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                        <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                        <YAxis stroke="#6b7280" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                          }}
                          formatter={(value: any) => [formatCurrency(value), 'Quote Value']}
                        />
                        <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Quote Status Distribution */}
              <Card className="border border-border/60 shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-medium text-foreground">Quote Status</CardTitle>
                  <p className="text-xs text-muted-foreground">Distribution overview</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-status-success-bg border border-status-success/10 rounded">
                      <div className="flex items-center">
                        <CheckCircle className="h-4 w-4 text-status-success mr-2" />
                        <span className="text-sm font-medium text-status-success">Approved</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-status-success">{metrics.approvedQuotes}</div>
                        <div className="text-xs text-muted-foreground">{formatCurrency(metrics.totalReceivables)}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-status-warning-bg border border-status-warning/10 rounded">
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 text-status-warning mr-2" />
                        <span className="text-sm font-medium text-status-warning">Pending</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-status-warning">{metrics.pendingQuotes}</div>
                        <div className="text-xs text-muted-foreground">{formatCurrency(metrics.pendingValue)}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted/50 border border-border/40 rounded">
                      <div className="flex items-center">
                        <AlertCircle className="h-4 w-4 text-muted-foreground mr-2" />
                        <span className="text-sm font-medium text-muted-foreground">Draft</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-foreground">{metrics.draftQuotes}</div>
                        <div className="text-xs text-muted-foreground">In progress</div>
                      </div>
                    </div>
                    {metrics.rejectedQuotes > 0 && (
                      <div className="flex items-center justify-between p-3 bg-destructive/5 border border-destructive/10 rounded">
                        <div className="flex items-center">
                          <XCircle className="h-4 w-4 text-destructive mr-2" />
                          <span className="text-sm font-medium text-destructive">Rejected</span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-destructive">{metrics.rejectedQuotes}</div>
                          <div className="text-xs text-muted-foreground">Need review</div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="mt-6 border border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-medium text-foreground">Recent Activity</CardTitle>
                <p className="text-xs text-muted-foreground">Your latest quotes and updates</p>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      <p className="text-gray-500">Loading recent activity...</p>
                    </div>
                  </div>
                ) : recentQuotes.length === 0 ? (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium mb-2">No recent activity</p>
                    <p className="text-sm text-gray-400">Start by creating your first quote</p>
                    <Link href="/quotes/new">
                      <Button className="mt-4">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Quote
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentQuotes.map((quote: QuoteWithDetails) => (
                      <div key={quote.id} className="flex items-center justify-between p-4 bg-muted/30 rounded border border-border/40 hover:border-border transition-all duration-200" data-testid={`recent-activity-${quote.id}`}>
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {getStatusIcon(quote.status)}
                          </div>
                          <div>
                            <h4 className="text-sm font-medium text-foreground" data-testid={`activity-title-${quote.id}`}>
                              {quote.title || `Quote #${quote.number}`}
                            </h4>
                            <div className="flex items-center space-x-3 text-xs text-muted-foreground mt-1">
                              <span>{quote.client.name}</span>
                              <span>•</span>
                              <span>{new Date(quote.createdAt!).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right flex items-center space-x-3">
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {formatCurrency(parseFloat(quote.total || "0"))}
                            </div>
                            <Badge variant={quote.status === "approved" ? "default" : quote.status === "pending" ? "secondary" : "outline"} className="text-xs mt-1">
                              {quote.status}
                            </Badge>
                          </div>
                          <Link href={quote.status === "proposal" ? `/proposals/${quote.id}/edit` : `/quotes/${quote.id}/edit`}>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <ArrowUpRight className="h-3 w-3" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
      </div>
    </div>
  );
}
