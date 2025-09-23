
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, TrendingUp, FileText, Users, DollarSign, Calendar, ArrowUpRight, Eye, BarChart3, Clock, CheckCircle, AlertCircle, XCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ResponsiveLayout from "@/components/layout/responsive-layout";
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
    const pendingQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "pending");
    const draftQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "draft");
    const rejectedQuotes = quotes.filter((q: QuoteWithDetails) => q.status === "rejected");
    
    const calculatedMetrics = {
      totalReceivables: approvedQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      overdueAmount: 0, // Placeholder - would need due date logic
      thisMonthQuotes: thisMonthQuotes.length,
      thisMonthValue: thisMonthQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      pendingValue: pendingQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      totalClients: clients.length,
      totalQuotes: quotes.length,
      draftQuotes: draftQuotes.length,
      pendingQuotes: pendingQuotes.length,
      approvedQuotes: approvedQuotes.length,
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
      case "approved": return "text-green-600";
      case "pending": return "text-yellow-600";
      case "rejected": return "text-red-600";
      default: return "text-gray-600";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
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
    <ResponsiveLayout>
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
        <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
          <div className="px-6 py-8">
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                <div className="mb-6 lg:mb-0">
                  <h1 className="text-3xl lg:text-4xl font-bold mb-2" data-testid="page-title">
                    Hello, {user?.username || 'quote-user'}
                  </h1>
                  <p className="text-blue-100 text-lg" data-testid="page-subtitle">
                    Here's what's happening with your business today
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link href="/quotes/new">
                    <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 font-semibold" data-testid="button-new-quote">
                      <Plus className="mr-2 h-5 w-5" />
                      New Quote
                    </Button>
                  </Link>
                  <Link href="/quotes">
                    <Button size="lg" variant="outline" className="border-white text-white hover:bg-white hover:text-blue-600 font-semibold bg-transparent" data-testid="button-view-quotes">
                      <Eye className="mr-2 h-5 w-5" />
                      View All Quotes
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 -mt-4 pb-8">
          <div className="max-w-7xl mx-auto">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-1">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900" data-testid="stat-total-receivables">
                        {formatCurrency(metrics.totalReceivables)}
                      </p>
                      <p className="text-sm text-green-600 flex items-center mt-1">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        +12% from last month
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <DollarSign className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-1">Active Quotes</p>
                      <p className="text-2xl font-bold text-gray-900" data-testid="stat-total-quotes">
                        {metrics.totalQuotes}
                      </p>
                      <p className="text-sm text-blue-600 flex items-center mt-1">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        {metrics.thisMonthQuotes} this month
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-1">Success Rate</p>
                      <p className="text-2xl font-bold text-gray-900" data-testid="success-rate">
                        {successRate}%
                      </p>
                      <p className="text-sm text-green-600 flex items-center mt-1">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        {metrics.approvedQuotes} approved
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <BarChart3 className="h-6 w-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 mb-1">Active Clients</p>
                      <p className="text-2xl font-bold text-gray-900" data-testid="active-clients">
                        {metrics.totalClients}
                      </p>
                      <p className="text-sm text-orange-600 flex items-center mt-1">
                        <Users className="h-4 w-4 mr-1" />
                        Growing network
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                      <Users className="h-6 w-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts and Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Monthly Performance Chart */}
              <Card className="lg:col-span-2 border-0 shadow-lg">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold text-gray-900">Monthly Performance</CardTitle>
                  <p className="text-sm text-gray-600">Quote volume and value trends</p>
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
              <Card className="border-0 shadow-lg">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold text-gray-900">Quote Status</CardTitle>
                  <p className="text-sm text-gray-600">Distribution overview</p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center">
                        <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                        <span className="font-medium text-green-700">Approved</span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-700">{metrics.approvedQuotes}</div>
                        <div className="text-xs text-green-600">{formatCurrency(metrics.totalReceivables)}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <div className="flex items-center">
                        <Clock className="h-5 w-5 text-yellow-500 mr-3" />
                        <span className="font-medium text-yellow-700">Pending</span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-yellow-700">{metrics.pendingQuotes}</div>
                        <div className="text-xs text-yellow-600">{formatCurrency(metrics.pendingValue)}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <AlertCircle className="h-5 w-5 text-gray-500 mr-3" />
                        <span className="font-medium text-gray-700">Draft</span>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-gray-700">{metrics.draftQuotes}</div>
                        <div className="text-xs text-gray-600">In progress</div>
                      </div>
                    </div>
                    {metrics.rejectedQuotes > 0 && (
                      <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                        <div className="flex items-center">
                          <XCircle className="h-5 w-5 text-red-500 mr-3" />
                          <span className="font-medium text-red-700">Rejected</span>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-red-700">{metrics.rejectedQuotes}</div>
                          <div className="text-xs text-red-600">Need review</div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card className="mt-8 border-0 shadow-lg">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">Recent Activity</CardTitle>
                <p className="text-sm text-gray-600">Your latest quotes and updates</p>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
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
                  <div className="space-y-4">
                    {recentQuotes.map((quote: QuoteWithDetails) => (
                      <div key={quote.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors" data-testid={`recent-activity-${quote.id}`}>
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            {getStatusIcon(quote.status)}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900" data-testid={`activity-title-${quote.id}`}>
                              {quote.title || `Quote #${quote.number}`}
                            </h4>
                            <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                              <span>{quote.client.name}</span>
                              <span>•</span>
                              <span>{new Date(quote.createdAt!).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right flex items-center space-x-4">
                          <div>
                            <div className="font-bold text-gray-900">
                              {formatCurrency(parseFloat(quote.total || "0"))}
                            </div>
                            <Badge variant={quote.status === "approved" ? "default" : quote.status === "pending" ? "secondary" : "outline"} className="text-xs">
                              {quote.status}
                            </Badge>
                          </div>
                          <Link href={`/quotes/${quote.id}/edit`}>
                            <Button variant="ghost" size="sm" className="text-gray-500 hover:text-gray-700">
                              <ArrowUpRight className="h-4 w-4" />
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
      </div>
    </ResponsiveLayout>
  );
}
