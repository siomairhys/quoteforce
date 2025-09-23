import { Card, CardContent } from "@/components/ui/card";
import ResponsiveLayout from "@/components/layout/responsive-layout";

export default function TemplatesPage() {
  return (
    <ResponsiveLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4" data-testid="page-title">Templates</h1>
        <p className="text-gray-600 mb-6" data-testid="page-description">
          Create and manage quote templates for different industries
        </p>

        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-medium mb-2">Templates Coming Soon</h3>
              <p className="text-gray-600">
                This feature will allow you to create reusable quote templates for different industries and project types.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </ResponsiveLayout>
  );
}