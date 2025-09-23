import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { FileText, Users, Settings, BarChart3, LogOut, Menu, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";

const navigationItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/quotes", label: "Quotes" },
  { href: "/clients", label: "Clients" },
  { href: "/templates", label: "Templates" },
  { href: "/reports", label: "Reports" },
];

interface ResponsiveLayoutProps {
  children: React.ReactNode;
}

function TopNavigation() {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const user = (userData as any)?.user;
  const company = (companyData as any)?.company;

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      setLocation("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <FileText className="text-white h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-gray-900" data-testid="app-title">
                QuoteForce
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link href="/dashboard">
              <a className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/dashboard" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-dashboard">
                Dashboard
              </a>
            </Link>
            <Link href="/quotes">
              <a className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/quotes" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-quotes">
                Quotes
              </a>
            </Link>
            <Link href="/clients">
              <a className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/clients" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-clients">
                Clients
              </a>
            </Link>
            <Link href="/templates">
              <a className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/templates" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-templates">
                Templates
              </a>
            </Link>
            <Link href="/reports">
              <a className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/reports" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-reports">
                Reports
              </a>
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin">
                <a className={cn(
                  "text-sm font-medium transition-colors hover:text-blue-600",
                  location === "/admin" ? "text-blue-600" : "text-gray-600"
                )} data-testid="nav-admin">
                  Admin
                </a>
              </Link>
            )}
          </nav>

          {/* Right side - User menu and actions */}
          <div className="hidden md:flex items-center space-x-4">
            <Link href="/quotes/new">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-new-quote">
                <Plus className="mr-2 h-4 w-4" />
                New Quote
              </Button>
            </Link>

            {/* User Profile */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium" data-testid="user-initials">
                  {user?.username?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <div className="hidden lg:block">
                <p className="text-sm font-medium text-gray-700" data-testid="user-name">
                  {user?.username || "User"}
                </p>
                <p className="text-xs text-gray-500" data-testid="company-name">
                  {company?.name || "Your Company"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900"
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 p-0"
                  data-testid="mobile-nav-trigger"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64">
                <div className="flex flex-col h-full">
                  {/* Mobile Logo */}
                  <div className="flex items-center space-x-2 pb-4 border-b">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <FileText className="text-white h-5 w-5" />
                    </div>
                    <span className="text-xl font-bold text-gray-900">QuoteForce</span>
                  </div>

                  {/* Mobile Navigation */}
                  <nav className="flex-1 py-4">
                    <div className="space-y-2">
                      {navigationItems.map((item) => {
                        const isActive = location === item.href;
                        return (
                          <Link key={item.href} href={item.href}>
                            <Button
                              variant="ghost"
                              className={cn(
                                "w-full justify-start text-gray-600 hover:text-gray-900",
                                isActive && "bg-blue-50 text-blue-600"
                              )}
                              onClick={() => setMobileMenuOpen(false)}
                              data-testid={`mobile-nav-${item.label.toLowerCase()}`}
                            >
                              {item.label}
                            </Button>
                          </Link>
                        );
                      })}
                    </div>

                    <div className="mt-6 pt-4 border-t">
                      <Link href="/quotes/new">
                        <Button 
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white mb-4"
                          onClick={() => setMobileMenuOpen(false)}
                          data-testid="mobile-button-new-quote"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          New Quote
                        </Button>
                      </Link>
                    </div>
                  </nav>

                  {/* Mobile User Profile */}
                  <div className="pt-4 border-t">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                        <span className="text-white font-medium">
                          {user?.username?.charAt(0).toUpperCase() || "U"}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-700">
                          {user?.username || "User"}
                        </p>
                        <p className="text-xs text-gray-500">
                          {company?.name || "Your Company"}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-gray-600"
                      onClick={() => {
                        handleLogout();
                        setMobileMenuOpen(false);
                      }}
                      data-testid="mobile-button-logout"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}

function TabNavigation() {
  const [location] = useLocation();

  const tabItems = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/quotes", label: "Quotes" },
    { href: "/clients", label: "Clients" },
    { href: "/templates", label: "Templates" },
    { href: "/reports", label: "Reports" },
  ];

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex space-x-8" aria-label="Tabs">
          {tabItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <a
                  className={cn(
                    "relative py-4 px-1 text-sm font-medium transition-colors duration-200",
                    isActive
                      ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                  )}
                  data-testid={`tab-${item.label.toLowerCase()}`}
                >
                  {item.label}
                  {isActive && (
                    <div className="absolute inset-0 bg-blue-50 -z-10 rounded-t-md" />
                  )}
                </a>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavigation />
      <TabNavigation />
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}