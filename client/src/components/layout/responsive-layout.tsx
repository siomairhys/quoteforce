import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { FileText, Users, Settings, BarChart3, LogOut, Menu, X, Plus, Home, Copy, Check, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const { data: apiKeysData } = useQuery({
    queryKey: ["/api/api-keys"],
  });

  const user = (userData as any)?.user;
  const company = (companyData as any)?.company;
  const apiKeys = (apiKeysData as any)?.apiKeys || [];

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      // Clear all auth-related cache to prevent stale data
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      await queryClient.clear();
      setLocation("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const obscureApiKey = (key: string) => {
    if (!key || key.length < 8) return key;
    const visibleChars = 4;
    const start = key.slice(0, visibleChars);
    const end = key.slice(-visibleChars);
    const middle = "•".repeat(Math.min(key.length - visibleChars * 2, 20));
    return `${start}${middle}${end}`;
  };

  const copyApiKey = async (key: string, keyId: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(keyId);
      toast({
        title: "API Key Copied",
        description: "The API key has been copied to your clipboard.",
      });
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy API key to clipboard.",
        variant: "destructive",
      });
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
              <span className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/dashboard" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-dashboard">
                Dashboard
              </span>
            </Link>
            <Link href="/quotes">
              <span className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/quotes" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-quotes">
                Quotes
              </span>
            </Link>
            <Link href="/clients">
              <span className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/clients" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-clients">
                Clients
              </span>
            </Link>
            <Link href="/templates">
              <span className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/templates" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-templates">
                Templates
              </span>
            </Link>
            <Link href="/reports">
              <span className={cn(
                "text-sm font-medium transition-colors hover:text-blue-600",
                location === "/reports" ? "text-blue-600" : "text-gray-600"
              )} data-testid="nav-reports">
                Reports
              </span>
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin">
                <span className={cn(
                  "text-sm font-medium transition-colors hover:text-blue-600",
                  location === "/admin" ? "text-blue-600" : "text-gray-600"
                )} data-testid="nav-admin">
                  Admin
                </span>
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

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center space-x-3 hover:bg-gray-50 rounded-lg px-2 py-1.5 transition-colors" data-testid="button-user-profile">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium" data-testid="user-initials">
                      {user?.username?.charAt(0).toUpperCase() || "U"}
                    </span>
                  </div>
                  <div className="hidden lg:block text-left">
                    <p className="text-sm font-medium text-gray-700" data-testid="user-name">
                      {user?.username || "User"}
                    </p>
                    <p className="text-xs text-gray-500" data-testid="company-name">
                      {company?.name || "Your Company"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium">
                        {user?.username?.charAt(0).toUpperCase() || "U"}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{user?.username || "User"}</p>
                      <p className="text-xs text-gray-500">{company?.name || "Your Company"}</p>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                {apiKeys.length > 0 && (
                  <>
                    <DropdownMenuLabel className="flex items-center text-xs font-normal text-gray-500">
                      <Key className="mr-2 h-3 w-3" />
                      API Keys
                    </DropdownMenuLabel>
                    {apiKeys.map((apiKey: any) => (
                      <DropdownMenuItem
                        key={apiKey.id}
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => copyApiKey(apiKey.key, apiKey.id)}
                        data-testid={`api-key-${apiKey.id}`}
                      >
                        <div className="flex-1 mr-2">
                          <p className="text-xs font-medium">{apiKey.name}</p>
                          <p className="text-xs text-gray-500 font-mono">{obscureApiKey(apiKey.key)}</p>
                        </div>
                        {copiedKey === apiKey.id ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-gray-400" />
                        )}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                  </>
                )}
                
                <DropdownMenuItem onClick={handleLogout} data-testid="dropdown-logout">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
                    
                    {apiKeys.length > 0 && (
                      <div className="mb-4 space-y-2">
                        <p className="text-xs font-medium text-gray-500 flex items-center">
                          <Key className="mr-2 h-3 w-3" />
                          API Keys
                        </p>
                        {apiKeys.map((apiKey: any) => (
                          <button
                            key={apiKey.id}
                            onClick={() => copyApiKey(apiKey.key, apiKey.id)}
                            className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors"
                            data-testid={`mobile-api-key-${apiKey.id}`}
                          >
                            <div className="flex-1 text-left mr-2">
                              <p className="text-xs font-medium">{apiKey.name}</p>
                              <p className="text-xs text-gray-500 font-mono">{obscureApiKey(apiKey.key)}</p>
                            </div>
                            {copiedKey === apiKey.id ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4 text-gray-400" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                    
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

export default function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavigation />
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}