import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ResponsiveLayout from "@/components/layout/responsive-layout";

export default function ReportsPage() {
  return (
    <ResponsiveLayout>
      {/* Hero Section with Gradient */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="px-6 py-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="mb-6 lg:mb-0">
                <h1 className="text-3xl lg:text-4xl font-bold mb-2" data-testid="page-title">
                  Reports
                </h1>
                <p className="text-blue-100 text-lg" data-testid="page-description">
                  View analytics and reports for your quotes and business
                </p>
              </div>
              <div className="flex gap-3">
                <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 font-semibold" data-testid="button-generate-report">
                  <BarChart3 className="mr-2 h-5 w-5" />
                  Generate Report
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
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
      </div>
    </ResponsiveLayout>
  );
}