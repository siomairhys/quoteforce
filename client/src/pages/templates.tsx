import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ResponsiveLayout from "@/components/layout/responsive-layout";

export default function TemplatesPage() {
  return (
    <ResponsiveLayout>
      {/* Header */}
      <header className="bg-card border-b border-border px-4 md:px-6 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold" data-testid="page-title">Templates</h2>
            <p className="text-sm text-muted-foreground" data-testid="page-description">
              Create and manage quote templates for different industries
            </p>
          </div>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-semibold" data-testid="button-new-template">
            <Plus className="mr-2 h-4 w-4" />
            New Template
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-4 md:p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-medium mb-2">Templates Coming Soon</h3>
              <p className="text-muted-foreground">
                This feature will allow you to create reusable quote templates for different industries and project types.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </ResponsiveLayout>
  );
}