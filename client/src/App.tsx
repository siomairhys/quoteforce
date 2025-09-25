import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuotesPage from "@/pages/quotes";
import QuoteEditor from "@/pages/quote-editor";
import ClientsPage from "@/pages/clients";
import TemplatesPage from "@/pages/templates";
import ReportsPage from "@/pages/reports";
import AdminPanel from "@/pages/admin";
import AuthPage from "@/pages/auth";
import CompanySetupPage from "@/pages/company-setup";
import LandingPage from "@/pages/landing";

function AuthenticatedRouter() {
  return (
    <Switch>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/quotes" component={QuotesPage} />
      <Route path="/quotes/new" component={QuoteEditor} />
      <Route path="/quotes/:id/edit" component={QuoteEditor} />
      <Route path="/clients" component={ClientsPage} />
      <Route path="/templates" component={TemplatesPage} />
      <Route path="/reports" component={ReportsPage} />
      <Route path="/admin" component={AdminPanel} />
      <Route path="/company-setup" component={CompanySetupPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={AuthPage} />
      <Route>
        <AuthenticatedRoute />
      </Route>
    </Switch>
  );
}

function AuthenticatedRoute() {
  const [, setLocation] = useLocation();
  const { data: userData, isLoading: authLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const { data: companyData, isLoading: companyLoading } = useQuery({
    queryKey: ["/api/company"],
    enabled: !!(userData as any)?.user,
    retry: false,
  });

  if (authLoading) {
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

  // Check if user needs to set up company profile
  if (companyLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium">Loading...</div>
          <div className="text-sm text-muted-foreground">Checking your company profile...</div>
        </div>
      </div>
    );
  }

  const company = (companyData as any)?.company;
  
  // Redirect admin users directly to admin panel
  if (user.role === 'admin' && window.location.pathname !== '/admin') {
    setLocation('/admin');
    return null;
  }
  
  // Regular users need company setup
  if (!company && user.role !== 'admin' && window.location.pathname !== '/company-setup') {
    // Use SPA navigation to keep URL in sync
    setLocation('/company-setup');
    return null;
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
