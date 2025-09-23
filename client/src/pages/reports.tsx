import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ResponsiveLayout from "@/components/layout/responsive-layout";

export default function ReportsPage() {
  return (
    <ResponsiveLayout>
      {/* Header */}
      <header className="bg-card border-b border-border px-4 md:px-6 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold" data-testid="page-title">Reports</h2>
            <p className="text-sm text-muted-foreground" data-testid="page-description">
              View analytics and reports for your quotes and business
            </p>
          </div>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold" data-testid="button-generate-report">
            <BarChart3 className="mr-2 h-4 w-4" />
            Generate Report
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-medium mb-2">Reports Coming Soon</h3>
              <p className="text-muted-foreground">
                This feature will provide analytics on your quotes, conversion rates, and business performance.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </ResponsiveLayout>
  );
}