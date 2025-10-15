
import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp, DollarSign, Users, FileText, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useMemo } from "react";

export default function ReportsPage() {
  const { data: quotesData } = useQuery({
    queryKey: ["/api/quotes"],
  });

  const quotes = (quotesData as any)?.quotes || [];

  // Calculate analytics data
  const analytics = useMemo(() => {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    // Status distribution
    const statusCount = quotes.reduce((acc: any, quote: any) => {
      acc[quote.status] = (acc[quote.status] || 0) + 1;
      return acc;
    }, {});

    const statusData = Object.entries(statusCount).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count as number,
    }));

    // Monthly data
    const monthlyData = Array.from({ length: 6 }, (_, i) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const month = date.toLocaleDateString('en-US', { month: 'short' });
      
      const monthQuotes = quotes.filter((quote: any) => {
        const quoteDate = new Date(quote.createdAt);
        return quoteDate.getMonth() === date.getMonth() && 
               quoteDate.getFullYear() === date.getFullYear();
      });

      return {
        month,
        quotes: monthQuotes.length,
        value: monthQuotes.reduce((sum: number, q: any) => sum + parseFloat(q.total || 0), 0),
        approved: monthQuotes.filter((q: any) => q.status === 'approved').length,
      };
    });

    // Overall metrics
    const totalValue = quotes.reduce((sum: number, q: any) => sum + parseFloat(q.total || 0), 0);
    const approvedQuotes = quotes.filter((q: any) => q.status === 'approved');
    const approvedValue = approvedQuotes.reduce((sum: number, q: any) => sum + parseFloat(q.total || 0), 0);
    const conversionRate = quotes.length > 0 ? (approvedQuotes.length / quotes.length) * 100 : 0;
    const avgQuoteValue = quotes.length > 0 ? totalValue / quotes.length : 0;

    // Recent activity (last 30 days)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const recentQuotes = quotes.filter((q: any) => new Date(q.createdAt) >= thirtyDaysAgo);

    return {
      statusData,
      monthlyData,
      totalQuotes: quotes.length,
      totalValue,
      approvedValue,
      conversionRate,
      avgQuoteValue,
      recentQuotes: recentQuotes.length,
    };
  }, [quotes]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
            Analytics & Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your quote performance and business metrics
          </p>
        </div>
        <div className="flex gap-3">
          <Button className="bg-primary hover:bg-primary/90" data-testid="button-export-report">
            <BarChart3 className="mr-2 h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Quotes</p>
                    <FileText className="h-4 w-4 text-muted-foreground/60" />
                  </div>
                  <p className="text-2xl font-medium text-foreground">{analytics.totalQuotes}</p>
                  <p className="text-xs text-muted-foreground flex items-center">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {analytics.recentQuotes} this month
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Value</p>
                    <DollarSign className="h-4 w-4 text-muted-foreground/60" />
                  </div>
                  <p className="text-2xl font-medium text-foreground">{formatCurrency(analytics.totalValue)}</p>
                  <p className="text-xs text-muted-foreground flex items-center">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Approved: {formatCurrency(analytics.approvedValue)}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Conversion Rate</p>
                    <TrendingUp className="h-4 w-4 text-muted-foreground/60" />
                  </div>
                  <p className="text-2xl font-medium text-foreground">{analytics.conversionRate.toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground flex items-center">
                    Quote to approval
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/60 shadow-sm hover:shadow-md transition-all duration-200">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Avg Quote Value</p>
                    <Calendar className="h-4 w-4 text-muted-foreground/60" />
                  </div>
                  <p className="text-2xl font-medium text-foreground">{formatCurrency(analytics.avgQuoteValue)}</p>
                  <p className="text-xs text-muted-foreground flex items-center">
                    Per quote
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Performance */}
            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-medium text-foreground">Monthly Performance</CardTitle>
                <p className="text-xs text-muted-foreground">Quote volume and value over time</p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.monthlyData}>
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
                        formatter={(value: any, name: string) => {
                          if (name === 'value') return [formatCurrency(value), 'Total Value'];
                          return [value, name === 'quotes' ? 'Total Quotes' : 'Approved'];
                        }}
                      />
                      <Legend />
                      <Bar dataKey="quotes" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Total Quotes" />
                      <Bar dataKey="approved" fill="#10b981" radius={[4, 4, 0, 0]} name="Approved" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Revenue Trend */}
            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-medium text-foreground">Revenue Trend</CardTitle>
                <p className="text-xs text-muted-foreground">Quote value progression</p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.monthlyData}>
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
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#3b82f6" 
                        strokeWidth={3}
                        dot={{ fill: '#3b82f6', r: 5 }}
                        name="Total Value"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Status Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-medium text-foreground">Quote Status Distribution</CardTitle>
                <p className="text-xs text-muted-foreground">Breakdown by status</p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.statusData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {analytics.statusData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-medium text-foreground">Performance Insights</CardTitle>
                <p className="text-xs text-muted-foreground">Key takeaways</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Strong Conversion</p>
                      <p className="text-sm text-muted-foreground">
                        {analytics.conversionRate.toFixed(1)}% of quotes are being approved, showing effective quote quality.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Average Deal Size</p>
                      <p className="text-sm text-muted-foreground">
                        Your average quote value is {formatCurrency(analytics.avgQuoteValue)}.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Recent Activity</p>
                      <p className="text-sm text-muted-foreground">
                        {analytics.recentQuotes} quotes created in the last 30 days.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Total Pipeline</p>
                      <p className="text-sm text-muted-foreground">
                        {formatCurrency(analytics.totalValue)} in total quote value across all statuses.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
      </div>
    </div>
  );
}
