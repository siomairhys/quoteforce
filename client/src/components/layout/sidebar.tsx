import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { FileText, Users, Settings, BarChart3, LogOut, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";

const navigationItems = [
  { href: "/dashboard", icon: BarChart3, label: "Dashboard" },
  { href: "/quotes", icon: FileText, label: "Quotes", count: true },
  { href: "/clients", icon: Users, label: "Clients" },
  { href: "/templates", icon: Settings, label: "Templates" },
  { href: "/reports", icon: BarChart3, label: "Reports" },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [location, setLocation] = useLocation();
  
  const { data: quotesData } = useQuery({
    queryKey: ["/api/quotes"],
  });
  
  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const company = (companyData as any)?.company;
  const user = (userData as any)?.user;
  const quotesCount = (quotesData as any)?.quotes?.length || 0;

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      // Use SPA navigation to redirect to landing page
      setLocation("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      {/* Logo and Company */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center">
            <FileText className="text-sidebar-primary-foreground h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-sidebar-foreground" data-testid="app-title">QuoteBuilder Pro</h1>
            <p className="text-xs text-sidebar-foreground/60" data-testid="company-name">
              {company?.name || "Your Company"}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-1">
          {navigationItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full justify-start h-10 px-4 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground"
                  )}
                  onClick={() => onNavigate?.()}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="mr-3 h-4 w-4" />
                  <span className="font-medium">{item.label}</span>
                  {item.count && quotesCount > 0 && (
                    <span className="ml-auto bg-sidebar-primary text-sidebar-primary-foreground text-xs px-2 py-0.5 rounded-full font-medium">
                      {quotesCount}
                    </span>
                  )}
                </Button>
              </Link>
            );
          })}
        </div>

        <div className="mt-8">
          <h3 className="text-xs font-medium text-sidebar-foreground/60 uppercase tracking-wider mb-3 px-4">
            Recent Quotes
          </h3>
          <div className="space-y-1">
            {((quotesData as any)?.quotes)?.slice(0, 3).map((quote: any) => (
              <Link key={quote.id} href={`/quotes/${quote.id}/edit`}>
                <Button
                  variant="ghost"
                  className="w-full justify-start p-3 h-auto text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  onClick={() => onNavigate?.()}
                  data-testid={`recent-quote-${quote.id}`}
                >
                  <div className="text-left">
                    <div className="font-medium text-sm">{quote.number}</div>
                    <div className="text-xs text-sidebar-foreground/50">{quote.client.name}</div>
                  </div>
                </Button>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-sidebar-primary to-accent rounded-full flex items-center justify-center">
            <span className="text-sidebar-primary-foreground text-sm font-medium" data-testid="user-initials">
              {user?.username?.charAt(0).toUpperCase() || "U"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-sidebar-foreground" data-testid="user-name">
              {user?.username || "User"}
            </p>
            <p className="text-xs text-sidebar-foreground/50 truncate" data-testid="user-email">
              {user?.email || "user@example.com"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent"
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function MobileNav() {
  const [open, setOpen] = useState(false);

  const handleNavigate = () => {
    setOpen(false);
  };

  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 w-9 p-0"
            data-testid="mobile-nav-trigger"
          >
            <Menu className="h-4 w-4" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent onNavigate={handleNavigate} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function Sidebar() {
  return (
    <div className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-sidebar-border bg-sidebar">
      <SidebarContent />
    </div>
  );
}
