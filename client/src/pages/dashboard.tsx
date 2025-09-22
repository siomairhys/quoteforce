import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, TrendingUp, FileText, Users, DollarSign, Calendar, ArrowUpRight, Eye, BarChart3, ArrowRight, Clock } from "lucide-react";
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
      {/* Dashboard Header - Matches Landing Page Style */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4" data-testid="page-title">
                Welcome back, {user?.username || 'Demo User'}
              </h1>
              <p className="text-xl text-gray-600" data-testid="page-description">
                Here's what's happening with your business today.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/quotes/new">
                <Button 
                  size="lg" 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 text-lg font-semibold rounded-lg"
                  data-testid="button-new-quote"
                >
                  <Plus className="mr-2 h-5 w-5" />
                  New Quote
                </Button>
              </Link>
              <Link href="/quotes">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-4 text-lg font-semibold rounded-lg"
                  data-testid="button-view-quotes"
                >
                  <FileText className="mr-2 h-5 w-5" />
                  View All Quotes
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Status Announcement Bar - Matches Landing Page Style */}
      <div className="bg-blue-600 text-white py-3 text-center">
        <p className="text-sm font-medium">
          ✨ Your business is growing - {metrics.totalClients} active clients and {quotes.length} quotes created
        </p>
      </div>

      <div className="bg-white">
        {/* Business Metrics Hero Section - Matches Landing Page Style */}
        <section className="py-20 px-6">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">Your business overview</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Track your quotes, clients, and revenue all in one place
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <DollarSign className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Total Revenue</h3>
                <p className="text-3xl font-bold text-blue-600 mb-2" data-testid="stat-total-receivables">
                  {formatCurrency(metrics.totalReceivables)}
                </p>
                <p className="text-gray-600">From approved quotes</p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <FileText className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Active Quotes</h3>
                <p className="text-3xl font-bold text-green-600 mb-2" data-testid="stat-active-quotes">
                  {quotes.length}
                </p>
                <p className="text-gray-600">Total quotes created</p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <Users className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Active Clients</h3>
                <p className="text-3xl font-bold text-purple-600 mb-2" data-testid="active-clients">
                  {metrics.totalClients}
                </p>
                <p className="text-gray-600">Business relationships</p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <TrendingUp className="h-8 w-8 text-orange-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">Success Rate</h3>
                <p className="text-3xl font-bold text-orange-600 mb-2" data-testid="success-rate">
                  {quotes.length > 0 ? Math.round((approvedQuotes.length / quotes.length) * 100) : 0}%
                </p>
                <p className="text-gray-600">Quote approval rate</p>
              </div>
            </div>

            <div className="text-center">
              <Link href="/quotes/new">
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-lg font-semibold"
                  data-testid="button-create-quote-hero"
                >
                  Create your next quote
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Analytics Section - Matches Landing Page Style */}
        <section className="py-20 px-6 bg-gradient-to-br from-blue-50 to-indigo-50">
          <div className="container mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-4xl font-bold text-gray-900 mb-6">
                  Track your business performance
                </h2>
                <div className="space-y-6">
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <BarChart3 className="text-white h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Revenue Analytics</h3>
                      <p className="text-gray-600">Monthly revenue: {formatCurrency(monthlyData.reduce((sum, month) => sum + month.value, 0) / 6)}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <TrendingUp className="text-white h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Growth Tracking</h3>
                      <p className="text-gray-600">Success rate: {quotes.length > 0 ? Math.round((approvedQuotes.length / quotes.length) * 100) : 0}% quote approval</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <Users className="text-white h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Client Growth</h3>
                      <p className="text-gray-600">{metrics.totalClients} active clients and growing</p>
                    </div>
                  </div>
                </div>
                <div className="mt-8">
                  <Link href="/quotes">
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-lg font-semibold"
                      data-testid="button-view-analytics"
                    >
                      View detailed analytics
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="relative">
                <div className="bg-white rounded-2xl shadow-2xl p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">Revenue Trend</h3>
                    <div className="flex space-x-2">
                      <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                      <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                      <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                    </div>
                  </div>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis 
                          dataKey="month" 
                          axisLine={false}
                          tickLine={false}
                          className="text-xs fill-gray-500"
                        />
                        <YAxis 
                          axisLine={false}
                          tickLine={false}
                          className="text-xs fill-gray-500"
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
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Actions Section - Matches Landing Page Style */}
        <section className="py-20 px-6 bg-white">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">Quick actions for your business</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Everything you need to manage quotes and grow your business
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                    <Plus className="h-6 w-6 text-blue-600" />
                  </div>
                  <CardTitle className="text-xl text-gray-900">Create New Quote</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    Start a new professional quote for your clients with our easy-to-use builder.
                  </p>
                  <Link href="/quotes/new">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-create-quote-card">
                      Create Quote
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                  <CardTitle className="text-xl text-gray-900">Manage Clients</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    Add new clients, update contact information, and track your business relationships.
                  </p>
                  <Link href="/clients">
                    <Button className="w-full bg-green-600 hover:bg-green-700 text-white" data-testid="button-manage-clients-card">
                      Manage Clients
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                    <BarChart3 className="h-6 w-6 text-purple-600" />
                  </div>
                  <CardTitle className="text-xl text-gray-900">View Reports</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">
                    Analyze your business performance with detailed reports and insights.
                  </p>
                  <Link href="/reports">
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" data-testid="button-view-reports-card">
                      View Reports
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Recent Activity Section - Matches Landing Page Style */}
        <section className="py-20 px-6 bg-gray-50">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">Recent activity</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Stay up to date with your latest quotes and client interactions
              </p>
            </div>

            {isLoading ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <Clock className="h-8 w-8 text-blue-600 animate-spin" />
                </div>
                <p className="text-xl text-gray-600">Loading your recent activity...</p>
              </div>
            ) : recentQuotes.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                  <FileText className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">No quotes yet</h3>
                <p className="text-xl text-gray-600 mb-8">Create your first quote to get started!</p>
                <Link href="/quotes/new">
                  <Button 
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 text-lg font-semibold"
                    data-testid="button-create-first-quote"
                  >
                    Create your first quote
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto space-y-6">
                {recentQuotes.map((quote: QuoteWithDetails, index: number) => (
                  <div 
                    key={quote.id} 
                    className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
                    data-testid={`recent-activity-${quote.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FileText className="text-blue-600 h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900" data-testid={`activity-title-${quote.id}`}>
                            {quote.title}
                          </h3>
                          <p className="text-gray-600">
                            {quote.client.name} • Created {new Date(quote.createdAt!).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(parseFloat(quote.total || "0"))}
                        </p>
                        <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium capitalize ${
                          quote.status === 'approved' ? 'bg-green-100 text-green-800' :
                          quote.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          quote.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {quote.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                
                <div className="text-center pt-8">
                  <Link href="/quotes">
                    <Button 
                      variant="outline" 
                      className="border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-3 text-lg font-semibold"
                      data-testid="button-view-all-quotes"
                    >
                      <Eye className="mr-2 h-5 w-5" />
                      View all quotes
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* CTA Section - Matches Landing Page Style */}
        <section className="py-20 px-6 bg-blue-600 text-white">
          <div className="container mx-auto text-center">
            <h2 className="text-4xl font-bold mb-6">Ready to create your next quote?</h2>
            <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
              Keep building your business with professional quotes that win more deals
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/quotes/new">
                <Button 
                  size="lg" 
                  className="bg-white text-blue-600 hover:bg-gray-50 px-8 py-4 text-lg font-semibold"
                  data-testid="button-create-quote-cta"
                >
                  Create new quote
                </Button>
              </Link>
              <Link href="/clients">
                <Button 
                  size="lg" 
                  variant="outline"
                  className="border-white text-white hover:bg-white/10 px-8 py-4 text-lg font-semibold"
                  data-testid="button-manage-clients-cta"
                >
                  Manage clients
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </ResponsiveLayout>
  );
}
