import { Card, CardContent } from "@/components/ui/card";
import ResponsiveLayout from "@/components/layout/responsive-layout";

export default function ReportsPage() {
  return (
    <ResponsiveLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4" data-testid="page-title">Reports</h1>
        <p className="text-gray-600 mb-6" data-testid="page-description">
          View analytics and reports for your quotes and business
        </p>

        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-medium mb-2">Reports Coming Soon</h3>
              <p className="text-gray-600">
                This feature will provide analytics on your quotes, conversion rates, and business performance.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </ResponsiveLayout>
  );
}