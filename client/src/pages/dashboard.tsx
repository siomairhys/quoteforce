import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, TrendingUp, FileText, Users, DollarSign, Calendar, ArrowUpRight, Eye, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ResponsiveLayout from "@/components/layout/responsive-layout";
import { QuoteWithDetails } from "@shared/schema";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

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
    
    const calculatedMetrics = {
      totalReceivables: approvedQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      overdueAmount: 0, // Placeholder - would need due date logic
      thisMonthQuotes: thisMonthQuotes.length,
      thisMonthValue: thisMonthQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      pendingValue: pendingQuotes.reduce((sum: number, q: QuoteWithDetails) => sum + parseFloat(q.total || "0"), 0),
      totalClients: clients.length,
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
      { name: 'Draft', value: quotes.filter((q: QuoteWithDetails) => q.status === 'draft').length, color: '#6B7280' },
      { name: 'Rejected', value: quotes.filter((q: QuoteWithDetails) => q.status === 'rejected').length, color: '#EF4444' }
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
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <ResponsiveLayout>
      {/* Modern Salesforce-inspired Header */}
      <header className="bg-white shadow-sm border-b px-4 md:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-3" data-testid="page-title">
                Welcome back, {user?.username || 'Demo User'}
              </h1>
              <p className="text-xl text-gray-600" data-testid="page-description">
                Here's your business performance at a glance
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/quotes/new">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md shadow-lg" data-testid="button-new-quote">
                  <Plus className="mr-2 h-5 w-5" />
                  Create Quote
                </Button>
              </Link>
              <Link href="/quotes">
                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-3 rounded-md shadow-lg bg-white" data-testid="button-view-quotes">
                  <FileText className="mr-2 h-5 w-5" />
                  All Quotes
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-4 md:p-8 bg-gray-50">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Key Metrics Section */}
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Financial Overview</h2>
                <p className="text-gray-600 mt-1">Track your revenue and receivables</p>
              </div>
              <Link href="/quotes/new">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md" data-testid="button-new-receivable">
                  <Plus className="mr-2 h-4 w-4" />
                  New Quote
                </Button>
              </Link>
            </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 font-medium">OVERDUE</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="stat-overdue">
                    {formatCurrency(metrics.overdueAmount)}
                  </p>
                  <p className="text-xs text-gray-500">0 Days</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 font-medium">NOT DUE</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="stat-not-due">
                    {formatCurrency(0)}
                  </p>
                  <p className="text-xs text-gray-500">30 Days</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 font-medium">TOTAL</p>
                  <p className="text-2xl font-bold text-blue-600" data-testid="stat-total-receivables">
                    {formatCurrency(metrics.totalReceivables)}
                  </p>
                  <p className="text-xs text-gray-500">Current</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 font-medium">PENDING VALUE</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="stat-pending-value">
                    {formatCurrency(metrics.pendingValue)}
                  </p>
                  <p className="text-xs text-gray-500">Awaiting approval</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <p className="text-sm text-gray-600 font-medium">THIS MONTH</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="stat-this-month">
                    {formatCurrency(metrics.thisMonthValue)}
                  </p>
                  <p className="text-xs text-green-600 flex items-center">
                    <ArrowUpRight className="w-3 h-3 mr-1" />
                    {metrics.thisMonthQuotes} quotes
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Charts and Analytics Section */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
          {/* Sales Trend Chart */}
          <Card className="xl:col-span-2 bg-white border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between">
                <span className="flex items-center">
                  <BarChart3 className="mr-2 h-5 w-5 text-blue-600" />
                  Sales and Revenue
                </span>
                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50" size="sm" data-testid="button-fiscal-year-filter">
                  This Fiscal Year ▼
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis 
                      dataKey="month" 
                      axisLine={false}
                      tickLine={false}
                      className="text-xs fill-muted-foreground"
                    />
                    <YAxis 
                      axisLine={false}
                      tickLine={false}
                      className="text-xs fill-muted-foreground"
                      tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                    />
                    <Bar 
                      dataKey="value" 
                      fill="#2563eb" 
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-200">
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600" data-testid="total-sales">
                    {formatCurrency(monthlyData.reduce((sum, month) => sum + month.value, 0))}
                  </div>
                  <div className="text-xs text-gray-500">Total Sales</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-gray-900" data-testid="monthly-avg">
                    {formatCurrency(monthlyData.reduce((sum, month) => sum + month.value, 0) / 6)}
                  </div>
                  <div className="text-xs text-gray-500">Monthly Avg</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600" data-testid="quote-avg">
                    {monthlyData.reduce((sum, month) => sum + month.count, 0)}
                  </div>
                  <div className="text-xs text-gray-500">Total Quotes</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Distribution */}
          <Card className="bg-white border-gray-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-semibold text-gray-900">Quote Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 flex items-center justify-center">
                {statusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        outerRadius={60}
                        innerRadius={30}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center text-gray-500">
                    No quote data available
                  </div>
                )}
              </div>
              <div className="space-y-2 mt-4">
                {statusData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div 
                        className="w-3 h-3 rounded-full mr-2" 
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm">{item.name}</span>
                    </div>
                    <span className="text-sm font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Business Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Active Clients</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="active-clients">
                    {metrics.totalClients}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Users className="text-blue-600 h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-green-600 text-sm">
                <ArrowUpRight className="w-4 h-4 mr-1" />
                +12% from last month
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Success Rate</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="success-rate">
                    {quotes.length > 0 ? Math.round((approvedQuotes.length / quotes.length) * 100) : 0}%
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <TrendingUp className="text-green-600 h-6 w-6" />
                </div>
              </div>
              <div className="mt-2">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                    style={{ 
                      width: `${quotes.length > 0 ? (approvedQuotes.length / quotes.length) * 100 : 0}%` 
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">Avg Quote Value</p>
                  <p className="text-2xl font-bold text-gray-900" data-testid="avg-quote-value">
                    {formatCurrency(approvedQuotes.length > 0 ? metrics.totalReceivables / approvedQuotes.length : 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                  <DollarSign className="text-orange-600 h-6 w-6" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-orange-600 text-sm">
                <TrendingUp className="w-4 h-4 mr-1" />
                {approvedQuotes.length} approved quotes
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="bg-white border-gray-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-gray-900 flex items-center justify-between">
              <span className="flex items-center">
                <Calendar className="mr-2 h-5 w-5 text-blue-600" />
                Recent Activity
              </span>
              <Link href="/quotes">
                <Button variant="ghost" className="text-gray-600 hover:text-gray-900 hover:bg-gray-100" size="sm" data-testid="button-view-all-activity">
                  <Eye className="mr-2 h-4 w-4" />
                  View All
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">
                Loading recent activity...
              </div>
            ) : recentQuotes.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No recent activity. Create your first quote to get started!
              </div>
            ) : (
              <div className="space-y-4">
                {recentQuotes.map((quote: QuoteWithDetails, index: number) => (
                  <div 
                    key={quote.id} 
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    data-testid={`recent-activity-${quote.id}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <FileText className="text-blue-600 h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900" data-testid={`activity-title-${quote.id}`}>
                          {quote.title}
                        </div>
                        <div className="text-sm text-gray-500">
                          {quote.client.name} • {new Date(quote.createdAt!).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-gray-900">
                        {formatCurrency(parseFloat(quote.total || "0"))}
                      </div>
                      <div className={`text-sm font-medium capitalize ${getStatusColor(quote.status)}`}>
                        {quote.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
