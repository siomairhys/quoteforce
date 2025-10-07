import React from "react";
import { useEffect } from "react";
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
import AdminLayout from "@/components/layout/admin-layout";
import ApiSettingsPage from "@/pages/api-settings";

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
          <Route path="/admin/pricing" component={AdminPanel} />
          <Route path="/admin/settings" component={AdminPanel} />
          <Route component={NotFound} />
        </Switch>
      </AdminLayout>
    );
  }

  // Regular users get the standard interface
  return (
    <Switch>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/quotes" component={QuotesPage} />
      <Route path="/quotes/new" component={QuoteEditor} />
      <Route path="/quotes/:id/edit" component={QuoteEditor} />
      <Route path="/clients" component={ClientsPage} />
      <Route path="/templates" component={TemplatesPage} />
      <Route path="/reports" component={ReportsPage} />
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
    if (!user) return;

    // Handle admin redirect
    if (user.role === 'admin' && !location.startsWith('/admin')) {
      setLocation('/admin');
      return;
    }

    // Handle regular user routing
    if (user.role !== 'admin') {
      // If company is loading, wait for it to complete
      if (companyLoading) return;

      // If no company exists and not on setup page, redirect to setup
      if (!company && location !== '/company-setup') {
        setLocation('/company-setup');
        return;
      }

      // If company exists and on setup page, redirect to dashboard
      if (company && location === '/company-setup') {
        setLocation('/dashboard');
        return;
      }

      // If company exists and no specific location, redirect to dashboard
      if (company && location === '/') {
        setLocation('/dashboard');
      }
    }
  }, [user, company, companyLoading, location, setLocation]);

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
    return <AuthPage />;
  }

  // Admin users get their own dedicated interface
  if (user.role === 'admin') {
    if (!location.startsWith('/admin')) {
      return null; // Will redirect via useEffect
    }
    return <AuthenticatedRouter />;
  }

  // Regular users need company setup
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

  // Only show loading/redirect if company doesn't exist and not on setup page
  if (!company && location !== '/company-setup') {
    return null; // Will redirect via useEffect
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