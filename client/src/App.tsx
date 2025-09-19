import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuoteEditor from "@/pages/quote-editor";
import ClientsPage from "@/pages/clients";
import TemplatesPage from "@/pages/templates";
import ReportsPage from "@/pages/reports";
import AuthPage from "@/pages/auth";

function AuthenticatedRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/quotes/new" component={QuoteEditor} />
      <Route path="/quotes/:id/edit" component={QuoteEditor} />
      <Route path="/clients" component={ClientsPage} />
      <Route path="/templates" component={TemplatesPage} />
      <Route path="/reports" component={ReportsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function Router() {
  const { data: userData, isLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium">Loading...</div>
          <div className="text-sm text-muted-foreground">Please wait while we check your authentication.</div>
        </div>
      </div>
    );
  }

  const user = (userData as any)?.user;
  if (!user) {
    return <AuthPage />;
  }

  return <AuthenticatedRouter />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
