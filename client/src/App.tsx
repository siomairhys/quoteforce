import React from "react";
import { useEffect } from "react";
import { Switch, Route, useLocation, useParams, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import QuotesPage from "@/pages/quotes";
import QuoteEditor from "@/pages/quote-editor";
import ProposalsPage from "@/pages/proposals";
import ProposalEditor from "@/pages/proposal-editor";
import ClientsPage from "@/pages/clients";
import TemplatesPage from "@/pages/templates";
import ReportsPage from "@/pages/reports";
import AdminPanel from "@/pages/admin";
import CompanySetupPage from "@/pages/company-setup";
import LandingPage from "@/pages/landing";
import AdminLayout from "@/components/layout/admin-layout";
import ScoroLayout from "@/components/layout/scoro-layout";
import ApiSettingsPage from "@/pages/api-settings";
import SettingsPage from "@/pages/settings";
import SigningPage from "@/pages/SigningPage";
import PaymentPage from "@/pages/PaymentPage";
import ChoosePaymentMethod from "@/pages/ChoosePaymentMethod";

// Redirect components to handle legacy URLs
function QuoteRedirect() {
  const params = useParams();
  return <Redirect to={`/quotes/${params.id}/edit`} />;
}

function ProposalRedirect() {
  const params = useParams();
  return <Redirect to={`/proposals/${params.id}/edit`} />;
}

function AuthenticatedRouter() {
  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;

  // Admin users get their own dedicated routing
  if (user?.role === 'admin') {
    return (
      <AdminLayout>
        <Switch>
          <Route path="/admin" component={AdminPanel} />
          <Route path="/admin/quotes" component={AdminPanel} />
          <Route path="/admin/users" component={AdminPanel} />
          <Route path="/admin/subscriptions" component={AdminPanel} />
          <Route path="/admin/pricing" component={AdminPanel} />
          <Route path="/admin/settings" component={AdminPanel} />
          <Route component={NotFound} />
        </Switch>
      </AdminLayout>
    );
  }

  // Regular users get the standard interface with Scoro layout
  return (
    <Switch>
      <Route path="/dashboard">
        <ScoroLayout><Dashboard /></ScoroLayout>
      </Route>
      <Route path="/quotes">
        <ScoroLayout><QuotesPage /></ScoroLayout>
      </Route>
      <Route path="/quotes/new">
        <ScoroLayout><QuoteEditor /></ScoroLayout>
      </Route>
      <Route path="/quotes/:id" component={QuoteRedirect} />
      <Route path="/quotes/:id/edit">
        <ScoroLayout><QuoteEditor /></ScoroLayout>
      </Route>
      <Route path="/proposals">
        <ScoroLayout><ProposalsPage /></ScoroLayout>
      </Route>
      <Route path="/proposals/new">
        <ScoroLayout><ProposalEditor /></ScoroLayout>
      </Route>
      <Route path="/proposals/:id" component={ProposalRedirect} />
      <Route path="/proposals/:id/edit">
        <ScoroLayout><ProposalEditor /></ScoroLayout>
      </Route>
      <Route path="/clients">
        <ScoroLayout><ClientsPage /></ScoroLayout>
      </Route>
      <Route path="/templates">
        <ScoroLayout><TemplatesPage /></ScoroLayout>
      </Route>
      <Route path="/reports">
        <ScoroLayout><ReportsPage /></ScoroLayout>
      </Route>
      <Route path="/settings">
        <ScoroLayout><SettingsPage /></ScoroLayout>
      </Route>
      <Route path="/company-setup">
        <ScoroLayout><CompanySetupPage /></ScoroLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      {/* Public signing pages - no authentication required */}
      <Route path="/sign/:token" component={SigningPage} />
      <Route path="/sign-proposal/:token" component={SigningPage} />
      {/* Public payment pages - no authentication required */}
      <Route path="/choose-payment/:token" component={ChoosePaymentMethod} />
      <Route path="/pay-quote/:token" component={PaymentPage} />
      <Route>
        <AuthenticatedRoute />
      </Route>
    </Switch>
  );
}

function AuthenticatedRoute() {
  const [location, setLocation] = useLocation();
  const { data: userData, isLoading: authLoading, error } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: (failureCount, error: any) => {
      // Don't retry if it's a 401 (unauthorized)
      if (error?.status === 401) return false;
      return failureCount < 2;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const { data: companyData, isLoading: companyLoading } = useQuery({
    queryKey: ["/api/company"],
    enabled: !!(userData as any)?.user && (userData as any)?.user?.role !== 'admin',
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  // Always call hooks at the top level - handle both admin and regular user navigation
  const user = (userData as any)?.user;
  const company = (companyData as any)?.company;

  useEffect(() => {
    if (!user && !authLoading && location !== '/') {
      setLocation('/');
      return;
    }

    if (!user) return;

    // Handle admin redirect
    if (user.role === 'admin' && !location.startsWith('/admin')) {
      setLocation('/admin');
      return;
    }

    // Handle regular user routing
    if (user.role !== 'admin') {
      // If on root path, redirect to dashboard
      if (location === '/') {
        setLocation('/dashboard');
      }
    }
  }, [user, location, setLocation, authLoading]);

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

  if (!user || error) {
    return <LandingPage />;
  }

  // Admin users get their own dedicated interface
  if (user.role === 'admin') {
    if (!location.startsWith('/admin')) {
      return null; // Will redirect via useEffect
    }
    return <AuthenticatedRouter />;
  }

  // Regular users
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