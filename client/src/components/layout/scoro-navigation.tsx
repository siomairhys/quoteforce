import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import {
  FileText,
  Users,
  LayoutTemplate,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  Search,
  Bell,
  HelpCircle,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

const navigationItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutTemplate },
  { href: "/quotes", label: "Quotes", icon: FileText },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
];

export default function ScoroNavigation() {
  const [location, setLocation] = useLocation();
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;

  const handleLogout = async () => {
    try {
      // Clear client-side cache immediately for faster UX
      queryClient.clear();
      
      // Call logout endpoint to clear server session
      await apiRequest("POST", "/api/auth/logout");
      
      // Redirect to landing page
      setLocation("/");
    } catch (error) {
      console.error("Logout failed:", error);
      // Still redirect to landing page even if logout API fails
      setLocation("/");
    }
  };

  return (
    <header className="bg-white border-b border-border sticky top-0 z-50">
      <div className="mx-auto px-6">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <div className="flex items-center space-x-6">
            <Link href="/dashboard">
              <button className="flex items-center space-x-2 bg-transparent border-0 cursor-pointer" data-testid="link-logo">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <FileText className="text-primary-foreground h-4 w-4" />
                </div>
                <span className="text-lg font-semibold text-foreground">
                  QuoteForce
                </span>
              </button>
            </Link>
          </div>

          {/* Main Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navigationItems.map((item) => {
              const isActive = location === item.href || location.startsWith(item.href + "/");
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={cn(
                      "px-4 py-2 text-sm font-medium rounded-md transition-colors bg-transparent border-0 cursor-pointer",
                      isActive
                        ? "text-primary bg-primary/5"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}
                    data-testid={`nav-${item.label.toLowerCase()}`}
                  >
                    {item.label}
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-3">
            {/* Search */}
            <div className="hidden md:flex items-center relative">
              <Popover open={isSearchExpanded} onOpenChange={setIsSearchExpanded}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
                    data-testid="button-search"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[480px] p-0" align="end">
                  <div className="p-4 space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Type something to search from the site."
                        className="pl-9 h-10 bg-background border-border"
                        data-testid="input-search"
                        autoFocus
                      />
                    </div>
                    <div className="flex items-start gap-2 p-3 bg-blue-50 rounded-md">
                      <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-white text-xs font-bold">i</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Type something to search from the site.
                      </p>
                    </div>
                    <div className="flex justify-end pt-2">
                      <Button
                        variant="link"
                        size="sm"
                        className="text-muted-foreground h-auto p-0 text-sm"
                      >
                        Search settings ⚙️
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
              data-testid="button-notifications"
            >
              <Bell className="h-4 w-4" />
            </Button>

            {/* Help */}
            <Button
              variant="ghost"
              size="sm"
              className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
              data-testid="button-help"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-9 px-3 text-sm font-medium text-foreground hover:bg-muted/50"
                  data-testid="button-user-menu"
                >
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-primary-foreground text-xs font-medium">
                        {user?.username?.charAt(0).toUpperCase() || "U"}
                      </span>
                    </div>
                    <span className="hidden md:inline">{user?.username || "User"}</span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium" data-testid="text-user-name">
                      {user?.username}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid="text-user-email">
                      {user?.email || "user@example.com"}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <Link href="/settings">
                  <DropdownMenuItem data-testid="link-settings">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} data-testid="button-logout">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
