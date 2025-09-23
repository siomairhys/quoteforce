import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function ClientsPage() {
  const openCreateDialog = () => {
    // Implement dialog opening logic here
    console.log("Opening create client dialog");
  };

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Clients</h1>
        <Button onClick={openCreateDialog} data-testid="button-new-client">
          <Plus className="mr-2 h-4 w-4" />
          New Client
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Client cards will be rendered here */}
        <p>No clients yet. Create your first client!</p>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Create Your First Client</h2>
        <Button onClick={openCreateDialog} data-testid="button-create-first-client">
          <Plus className="mr-2 h-4 w-4" />
          Create Your First Client
        </Button>
      </div>
    </div>
  );
}