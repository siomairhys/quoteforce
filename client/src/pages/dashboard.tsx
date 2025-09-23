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

  // Clean dashboard - all styling removed, ready for new Salesforce-inspired design
  return (
    <ResponsiveLayout>
      <div>
        <h1 data-testid="page-title">Dashboard for {user?.username || 'Demo User'}</h1>
        
        <div>
          <Link href="/quotes/new">
            <Button data-testid="button-new-quote">
              <Plus />
              New Quote
            </Button>
          </Link>
          <Link href="/quotes">
            <Button data-testid="button-view-quotes">
              <FileText />
              View Quotes
            </Button>
          </Link>
        </div>

        <div data-testid="stat-overdue">{formatCurrency(metrics.overdueAmount)}</div>
        <div data-testid="stat-not-due">{formatCurrency(0)}</div>
        <div data-testid="stat-total-receivables">{formatCurrency(metrics.totalReceivables)}</div>
        <div data-testid="stat-pending-value">{formatCurrency(metrics.pendingValue)}</div>
        <div data-testid="stat-this-month">{formatCurrency(metrics.thisMonthValue)}</div>

        <div data-testid="active-clients">{metrics.totalClients}</div>
        <div data-testid="success-rate">{quotes.length > 0 ? Math.round((approvedQuotes.length / quotes.length) * 100) : 0}%</div>
        <div data-testid="avg-quote-value">{formatCurrency(approvedQuotes.length > 0 ? metrics.totalReceivables / approvedQuotes.length : 0)}</div>

        <div>
          {isLoading ? (
            <div>Loading...</div>
          ) : recentQuotes.length === 0 ? (
            <div>No recent activity</div>
          ) : (
            <div>
              {recentQuotes.map((quote: QuoteWithDetails) => (
                <div key={quote.id} data-testid={`recent-activity-${quote.id}`}>
                  <div data-testid={`activity-title-${quote.id}`}>{quote.title}</div>
                  <div>{quote.client.name} • {new Date(quote.createdAt!).toLocaleDateString()}</div>
                  <div>{formatCurrency(parseFloat(quote.total || "0"))}</div>
                  <div>{quote.status}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ResponsiveLayout>
  );
}
