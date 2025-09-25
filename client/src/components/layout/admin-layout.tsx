
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Shield, FileText, Users, Settings, BarChart3, LogOut, Menu, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";

const adminNavigationItems = [
  { href: "/admin", label: "Overview", icon: BarChart3 },
  { href: "/admin/quotes", label: "All Quotes", icon: FileText },
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/pricing", label: "Pricing Rules", icon: TrendingUp },
  { href: "/admin/settings", label: "System Settings", icon: Settings },
];

interface AdminLayoutProps {
  children: React.ReactNode;
}

function AdminNavigation() {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;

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

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Admin Logo */}
          <div className="flex items-center">
            <Link href="/admin" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Shield className="text-white h-5 w-5" />
              </div>
              <span className="text-xl font-bold text-gray-900" data-testid="admin-title">
                QuoteForce Admin
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            {adminNavigationItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <a className={cn(
                  "text-sm font-medium transition-colors hover:text-primary flex items-center space-x-2",
                  location === item.href ? "text-primary" : "text-gray-600"
                )} data-testid={`admin-nav-${item.label.toLowerCase().replace(' ', '-')}`}>
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </a>
              </Link>
            ))}
          </nav>

          {/* Right side - Admin user info */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium" data-testid="admin-user-initials">
                  {user?.username?.charAt(0).toUpperCase() || "A"}
                </span>
              </div>
              <div className="hidden lg:block">
                <p className="text-sm font-medium text-gray-900" data-testid="admin-user-name">
                  {user?.username || "Admin"}
                </p>
                <p className="text-xs text-gray-500" data-testid="admin-role">
                  System Administrator
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                data-testid="admin-button-logout"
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
                  className="h-9 w-9 p-0 text-gray-600 hover:bg-gray-100"
                  data-testid="admin-mobile-nav-trigger"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64 bg-white border-gray-200">
                <div className="flex flex-col h-full">
                  {/* Mobile Admin Logo */}
                  <div className="flex items-center space-x-2 pb-4 border-b border-gray-200">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                      <Shield className="text-white h-5 w-5" />
                    </div>
                    <span className="text-xl font-bold text-gray-900">Admin Panel</span>
                  </div>

                  {/* Mobile Navigation */}
                  <nav className="flex-1 py-4">
                    <div className="space-y-2">
                      {adminNavigationItems.map((item) => {
                        const isActive = location === item.href;
                        return (
                          <Link key={item.href} href={item.href}>
                            <Button
                              variant="ghost"
                              className={cn(
                                "w-full justify-start text-gray-600 hover:text-gray-900 hover:bg-gray-100",
                                isActive && "bg-primary/10 text-primary hover:bg-primary/20"
                              )}
                              onClick={() => setMobileMenuOpen(false)}
                              data-testid={`admin-mobile-nav-${item.label.toLowerCase().replace(' ', '-')}`}
                            >
                              <item.icon className="mr-3 h-4 w-4" />
                              {item.label}
                            </Button>
                          </Link>
                        );
                      })}
                    </div>
                  </nav>

                  {/* Mobile User Profile */}
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-primary to-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-medium">
                          {user?.username?.charAt(0).toUpperCase() || "A"}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">
                          {user?.username || "Admin"}
                        </p>
                        <p className="text-xs text-gray-500">
                          System Administrator
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-gray-600 border-gray-200 hover:bg-gray-100"
                      onClick={() => {
                        handleLogout();
                        setMobileMenuOpen(false);
                      }}
                      data-testid="admin-mobile-button-logout"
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

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <AdminNavigation />
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
