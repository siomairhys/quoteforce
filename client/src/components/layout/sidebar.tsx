import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { FileText, Users, BarChart3, Settings, LogOut, Menu, X, Key, Copy, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const navigationItems = [
  { href: "/dashboard", icon: BarChart3, label: "Dashboard" },
  { href: "/quotes", icon: FileText, label: "Quotes", count: true },
  { href: "/clients", icon: Users, label: "Clients" },
  { href: "/templates", icon: Settings, label: "Templates" },
  { href: "/reports", icon: BarChart3, label: "Reports" },
  { href: "/api-settings", icon: Key, label: "API Integration" },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [location, setLocation] = useLocation();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isKeyVisible, setIsKeyVisible] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const { toast } = useToast();

  const { data: quotesData } = useQuery({
    queryKey: ["/api/quotes"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const { data: apiKeysData } = useQuery({
    queryKey: ["/api/api-keys"],
  });

  const company = (companyData as any)?.company;
  const user = (userData as any)?.user;
  const quotesCount = (quotesData as any)?.quotes?.length || 0;
  const apiKeys = (apiKeysData as any)?.apiKeys || [];
  const primaryApiKey = apiKeys.find((key: any) => key.isActive) || apiKeys[0];

  const handleLogout = async () => {
    try {
      // Clear client-side cache immediately for faster UX
      queryClient.clear();
      
      // Call logout endpoint to clear server session
      await apiRequest("POST", "/api/auth/logout");
      
      // Redirect directly to login page
      setLocation("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      // Still redirect to login even if logout API fails
      setLocation("/login");
    }
  };

  const copyApiKey = () => {
    if (primaryApiKey) {
      navigator.clipboard.writeText(primaryApiKey.key);
      setCopiedKey(true);
      toast({ title: "API Key copied to clipboard" });
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const obscureKey = (key: string) => {
    if (!key) return "";
    const prefix = key.substring(0, 7);
    const suffix = key.substring(key.length - 4);
    return `${prefix}${"•".repeat(32)}${suffix}`;
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white">
      {/* Logo and Company */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <FileText className="text-white h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white" data-testid="app-title">QuoteBuilder</h1>
            <p className="text-xs text-gray-400" data-testid="company-name">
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
                    "w-full justify-start h-10 px-4 text-gray-300 hover:bg-gray-800 hover:text-white",
                    isActive && "bg-blue-600 text-white hover:bg-blue-700"
                  )}
                  onClick={() => onNavigate?.()}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="mr-3 h-4 w-4" />
                  <span className="font-medium">{item.label}</span>
                  {item.count && quotesCount > 0 && (
                    <span className="ml-auto bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full font-medium">
                      {quotesCount}
                    </span>
                  )}
                </Button>
              </Link>
            );
          })}
        </div>

        <div className="mt-8">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3 px-4">
            Recent Quotes
          </h3>
          <div className="space-y-1">
            {((quotesData as any)?.quotes)?.slice(0, 3).map((quote: any) => (
              <Link key={quote.id} href={`/quotes/${quote.id}/edit`}>
                <Button
                  variant="ghost"
                  className="w-full justify-start p-3 h-auto text-gray-300 hover:bg-gray-800 hover:text-white"
                  onClick={() => onNavigate?.()}
                  data-testid={`recent-quote-${quote.id}`}
                >
                  <div className="text-left">
                    <div className="font-medium text-sm">{quote.number}</div>
                    <div className="text-xs text-gray-400">{quote.client.name}</div>
                  </div>
                </Button>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-gray-800">
        <Collapsible open={isProfileOpen} onOpenChange={setIsProfileOpen}>
          <div className="flex items-center space-x-3">
            <CollapsibleTrigger asChild>
              <button className="flex items-center space-x-3 flex-1 cursor-pointer hover:opacity-80 text-left bg-transparent border-0 p-0">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium" data-testid="user-initials">
                    {user?.username?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate text-white" data-testid="user-name">
                    {user?.username || "User"}
                  </p>
                  <p className="text-xs text-gray-400 truncate" data-testid="user-email">
                    {user?.email || "user@example.com"}
                  </p>
                </div>
              </button>
            </CollapsibleTrigger>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-gray-300 hover:text-white hover:bg-gray-800"
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
          
          <CollapsibleContent>
            <div className="mt-3 p-3 bg-gray-800 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Key className="h-3 w-3 text-gray-400" />
                  <span className="text-xs font-medium text-gray-300">API Key</span>
                </div>
                <Link href="/api-settings">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-blue-400 hover:text-blue-300 hover:bg-gray-700"
                    onClick={() => onNavigate?.()}
                  >
                    Manage
                  </Button>
                </Link>
              </div>
              
              {primaryApiKey ? (
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 text-xs text-gray-300 bg-gray-900 px-2 py-1.5 rounded font-mono truncate">
                      {isKeyVisible ? primaryApiKey.key : obscureKey(primaryApiKey.key)}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsKeyVisible(!isKeyVisible)}
                      className="h-7 w-7 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                      data-testid="button-toggle-key-visibility"
                    >
                      {isKeyVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={copyApiKey}
                      className="h-7 w-7 p-0 text-gray-400 hover:text-white hover:bg-gray-700"
                      data-testid="button-copy-api-key"
                    >
                      {copiedKey ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500">
                    {primaryApiKey.name}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-gray-500">No API key available</p>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>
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
    <div className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-gray-800 bg-gray-900">
      <SidebarContent />
    </div>
  );
}