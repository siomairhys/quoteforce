import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, TrendingUp, TrendingDown, FileText, Users, DollarSign, Calendar, ArrowUpRight, Eye, BarChart3, Clock } from "lucide-react";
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
      {/* Hero Section */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl lg:text-6xl" data-testid="page-title">
              Welcome back, {user?.username || 'Demo User'}
            </h1>
            <p className="mt-6 text-xl text-gray-600 max-w-3xl mx-auto">
              Track your business performance and manage quotes with powerful insights
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/quotes/new">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg" data-testid="button-new-quote">
                  <Plus className="mr-2 h-5 w-5" />
                  Create New Quote
                </Button>
              </Link>
              <Link href="/quotes">
                <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-3 text-lg" data-testid="button-view-quotes">
                  <FileText className="mr-2 h-5 w-5" />
                  View All Quotes
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Metrics Section */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Business Overview</h2>
            <p className="mt-4 text-xl text-gray-600">Track your revenue and key performance indicators</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">OVERDUE</p>
                  <p className="text-2xl font-bold text-red-600 mt-2" data-testid="stat-overdue">
                    {formatCurrency(metrics.overdueAmount)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <TrendingDown className="text-red-600 h-6 w-6" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">NOT DUE</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2" data-testid="stat-not-due">
                    {formatCurrency(0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Clock className="text-green-600 h-6 w-6" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">TOTAL</p>
                  <p className="text-2xl font-bold text-blue-600 mt-2" data-testid="stat-total-receivables">
                    {formatCurrency(metrics.totalReceivables)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="text-blue-600 h-6 w-6" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">PENDING</p>
                  <p className="text-2xl font-bold text-orange-600 mt-2" data-testid="stat-pending-value">
                    {formatCurrency(metrics.pendingValue)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Clock className="text-orange-600 h-6 w-6" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">THIS MONTH</p>
                  <p className="text-2xl font-bold text-green-600 mt-2" data-testid="stat-this-month">
                    {formatCurrency(metrics.thisMonthValue)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-green-600 h-6 w-6" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Performance Cards Section */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Performance Insights</h2>
            <p className="mt-4 text-xl text-gray-600">Key metrics that drive your business forward</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-8 rounded-xl border border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Users className="text-white h-6 w-6" />
                </div>
                <div className="text-blue-600 text-sm font-medium">↗ +12%</div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Active Clients</h3>
              <p className="text-3xl font-bold text-gray-900 mb-2" data-testid="active-clients">
                {metrics.totalClients}
              </p>
              <p className="text-gray-600">Growing client base</p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-8 rounded-xl border border-green-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
                  <TrendingUp className="text-white h-6 w-6" />
                </div>
                <div className="text-green-600 text-sm font-medium">Success Rate</div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Quote Approval</h3>
              <p className="text-3xl font-bold text-gray-900 mb-2" data-testid="success-rate">
                {quotes.length > 0 ? Math.round((approvedQuotes.length / quotes.length) * 100) : 0}%
              </p>
              <p className="text-gray-600">Conversion efficiency</p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-8 rounded-xl border border-purple-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center">
                  <DollarSign className="text-white h-6 w-6" />
                </div>
                <div className="text-purple-600 text-sm font-medium">Average</div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Quote Value</h3>
              <p className="text-3xl font-bold text-gray-900 mb-2" data-testid="avg-quote-value">
                {formatCurrency(approvedQuotes.length > 0 ? metrics.totalReceivables / approvedQuotes.length : 0)}
              </p>
              <p className="text-gray-600">Per approved quote</p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Activity Section */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">Recent Activity</h2>
            <p className="mt-4 text-xl text-gray-600">Stay updated with your latest quotes and client interactions</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {isLoading ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center px-4 py-2 font-semibold leading-6 text-sm shadow rounded-md text-blue-600 bg-blue-50">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Loading recent activity...
                </div>
              </div>
            ) : recentQuotes.length === 0 ? (
              <div className="text-center py-16">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-4 text-lg font-medium text-gray-900">No recent activity</h3>
                <p className="mt-2 text-gray-600">Create your first quote to get started!</p>
                <div className="mt-6">
                  <Link href="/quotes/new">
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                      <Plus className="mr-2 h-4 w-4" />
                      Create Quote
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {recentQuotes.map((quote: QuoteWithDetails, index: number) => (
                  <div 
                    key={quote.id} 
                    className="p-6 hover:bg-gray-50 transition-colors"
                    data-testid={`recent-activity-${quote.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <FileText className="text-blue-600 h-6 w-6" />
                        </div>
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900" data-testid={`activity-title-${quote.id}`}>
                            {quote.title}
                          </h4>
                          <p className="text-gray-600">
                            {quote.client.name} • {new Date(quote.createdAt!).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-bold text-gray-900">
                          {formatCurrency(parseFloat(quote.total || "0"))}
                        </div>
                        <div className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(quote.status)}`}>
                          {quote.status}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
