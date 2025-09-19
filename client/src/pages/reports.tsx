import { Card, CardContent } from "@/components/ui/card";
import Sidebar from "@/components/layout/sidebar";

export default function ReportsPage() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-card border-b border-border px-4 md:px-6 py-6">
          <div>
            <h2 className="text-2xl font-bold" data-testid="page-title">Reports</h2>
            <p className="text-sm text-muted-foreground" data-testid="page-description">
              View analytics and reports for your quotes and business
            </p>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          <Card>
            <CardContent className="flex items-center justify-center h-64">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">Reports Coming Soon</h3>
                <p className="text-muted-foreground">
                  This feature will provide analytics on your quotes, conversion rates, and business performance.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}