import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Shield, FileText, Users, Settings, BarChart3, LogOut, Menu, TrendingUp, Bell, HelpCircle, ChevronDown, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";

const adminNavigationItems = [
  { href: "/admin", label: "Overview", icon: BarChart3 },
  { href: "/admin/quotes", label: "Quotes", icon: FileText },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/admin/pricing", label: "Pricing", icon: TrendingUp },
  { href: "/admin/settings", label: "Settings", icon: Settings },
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
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      await queryClient.clear();
      setLocation("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="bg-white border-b border-border sticky top-0 z-50">
      <div className="mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          {/* Admin Logo */}
          <div className="flex items-center space-x-6">
            <Link href="/admin">
              <button className="flex items-center space-x-2 bg-transparent border-0 cursor-pointer" data-testid="admin-title">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <Shield className="text-primary-foreground h-4 w-4" />
                </div>
                <span className="text-lg font-semibold text-foreground">
                  QuoteForce Admin
                </span>
              </button>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            <Link href="/admin">
              <button
                className={cn(
                  "px-4 py-2 rounded-md text-base font-semibold transition-colors",
                  location === "/admin"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="link-overview"
              >
                Overview
              </button>
            </Link>
            <Link href="/admin/quotes">
              <button
                className={cn(
                  "px-4 py-2 rounded-md text-base font-semibold transition-colors",
                  location === "/admin/quotes"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="link-quotes"
              >
                Quotes
              </button>
            </Link>
            <Link href="/admin/users">
              <button
                className={cn(
                  "px-4 py-2 rounded-md text-base font-semibold transition-colors",
                  location === "/admin/users"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="link-users"
              >
                Users
              </button>
            </Link>
            <Link href="/admin/subscriptions">
              <button
                className={cn(
                  "px-4 py-2 rounded-md text-base font-semibold transition-colors",
                  location === "/admin/subscriptions"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="link-subscriptions"
              >
                Subscriptions
              </button>
            </Link>
            <Link href="/admin/pricing">
              <button
                className={cn(
                  "px-4 py-2 rounded-md text-base font-semibold transition-colors",
                  location === "/admin/pricing"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="link-pricing"
              >
                Pricing
              </button>
            </Link>
            <Link href="/admin/settings">
              <button
                className={cn(
                  "px-4 py-2 rounded-md text-base font-semibold transition-colors",
                  location === "/admin/settings"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:text-foreground hover:bg-muted/50"
                )}
                data-testid="link-settings"
              >
                Settings
              </button>
            </Link>
          </nav>

          {/* Right side - Admin actions */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Notifications */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 p-0 text-gray-700 hover:text-foreground hover:bg-gray-100 relative"
                  data-testid="admin-button-notifications"
                >
                  <Bell className="h-5 w-5" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">Notifications</h4>
                    <Button variant="ghost" size="sm" className="h-auto p-0 text-xs text-primary">
                      Mark all as read
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <div className="p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors cursor-pointer">
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-primary rounded-full mt-1.5"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">New quote submitted</p>
                          <p className="text-xs text-muted-foreground">Quote #1234 pending approval</p>
                          <p className="text-xs text-muted-foreground mt-1">2 minutes ago</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-transparent rounded-full mt-1.5"></div>
                        <div className="flex-1">
                          <p className="text-sm">User registration</p>
                          <p className="text-xs text-muted-foreground">New user account created</p>
                          <p className="text-xs text-muted-foreground mt-1">1 hour ago</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-transparent rounded-full mt-1.5"></div>
                        <div className="flex-1">
                          <p className="text-sm">System update</p>
                          <p className="text-xs text-muted-foreground">New features available</p>
                          <p className="text-xs text-muted-foreground mt-1">3 hours ago</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full" size="sm">
                    View all notifications
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Help */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 p-0 text-gray-700 hover:text-foreground hover:bg-gray-100"
                  data-testid="admin-button-help"
                >
                  <HelpCircle className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72" align="end">
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Help & Support</h4>
                  <div className="space-y-1">
                    <Button variant="ghost" className="w-full justify-start h-auto p-2 text-sm font-normal" asChild>
                      <a href="#" onClick={(e) => e.preventDefault()}>
                        <FileText className="mr-2 h-4 w-4" />
                        Documentation
                      </a>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start h-auto p-2 text-sm font-normal" asChild>
                      <a href="#" onClick={(e) => e.preventDefault()}>
                        <Users className="mr-2 h-4 w-4" />
                        Contact Support
                      </a>
                    </Button>
                    <Button variant="ghost" className="w-full justify-start h-auto p-2 text-sm font-normal" asChild>
                      <a href="#" onClick={(e) => e.preventDefault()}>
                        <Settings className="mr-2 h-4 w-4" />
                        System Status
                      </a>
                    </Button>
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground">
                      Version 1.0.0
                    </p>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-9 px-3 text-sm font-medium text-gray-900 hover:bg-gray-100"
                  data-testid="admin-button-user-menu"
                >
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-primary-foreground text-xs font-medium" data-testid="admin-user-initials">
                        {user?.username?.charAt(0).toUpperCase() || "A"}
                      </span>
                    </div>
                    <span className="text-gray-900" data-testid="admin-user-name">{user?.username || "Admin"}</span>
                    <ChevronDown className="h-3 w-3 text-gray-600" />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium">{user?.username}</p>
                    <p className="text-xs text-muted-foreground" data-testid="admin-role">System Administrator</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <Link href="/admin/settings">
                  <DropdownMenuItem>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} data-testid="admin-button-logout">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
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
                  className="h-9 w-9 p-0 text-muted-foreground hover:bg-muted/50"
                  data-testid="admin-mobile-nav-trigger"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64 bg-white border-border">
                <div className="flex flex-col h-full">
                  {/* Mobile Admin Logo */}
                  <div className="flex items-center space-x-2 pb-4 border-b border-border">
                    <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                      <Shield className="text-primary-foreground h-4 w-4" />
                    </div>
                    <span className="text-lg font-semibold text-foreground">Admin Panel</span>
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
                                "w-full justify-start text-muted-foreground hover:text-foreground hover:bg-muted/50",
                                isActive && "bg-primary/5 text-primary hover:bg-primary/10"
                              )}
                              onClick={() => setMobileMenuOpen(false)}
                              data-testid={`admin-mobile-nav-${item.label.toLowerCase().replace(" ", "-")}`}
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
                  <div className="pt-4 border-t border-border">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                        <span className="text-primary-foreground font-medium">
                          {user?.username?.charAt(0).toUpperCase() || "A"}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">
                          {user?.username || "Admin"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          System Administrator
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-muted-foreground border-border hover:bg-muted/50"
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
      <main className="mx-auto px-6 py-6">
        {children}
      </main>
    </div>
  );
}