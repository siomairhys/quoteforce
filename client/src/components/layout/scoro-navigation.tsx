import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Loader2 } from "lucide-react";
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
  Pin,
  PinOff,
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
import { TrafficLoginModal } from "@/components/traffic-login-modal";

const navigationItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutTemplate },
  { href: "/quotes", label: "Quotes", icon: FileText },
  { href: "/proposals", label: "Proposals", icon: FileText },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
];

interface SearchResult {
  type: 'quote' | 'client' | 'proposal';
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export default function ScoroNavigation() {
  const [location, setLocation] = useLocation();
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [trafficModalOpen, setTrafficModalOpen] = useState(false);
  const [selectedTrafficCredentials, setSelectedTrafficCredentials] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;

  // Debounced search function with proper cancellation
  const abortControllerRef = useRef<AbortController | null>(null);
  
  useEffect(() => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      // Create new abort controller for this request
      abortControllerRef.current = new AbortController();
      setIsSearching(true);
      
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(searchQuery)}`,
          { signal: abortControllerRef.current.signal }
        );
        if (response.ok) {
          const data = await response.json();
          setSearchResults(data.results || []);
        }
      } catch (error: any) {
        // Ignore abort errors
        if (error.name !== 'AbortError') {
          console.error("Search error:", error);
        }
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [searchQuery]);

  const handleSearchResultClick = useCallback((url: string) => {
    setIsSearchExpanded(false);
    setSearchQuery("");
    setSearchResults([]);
    setLocation(url);
  }, [setLocation]);

  // Fetch notifications from API
  const { data: notificationsData, refetch: refetchNotifications } = useQuery({
    queryKey: ["/api/notifications"],
  });

  const notifications = (notificationsData as any)?.notifications || [];

  // Sort notifications: pinned first, then by date
  const sortedNotifications = [...notifications].sort((a, b) => {
    if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Mark notification as read
  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      return apiRequest("PATCH", `/api/notifications/${notificationId}/read`, {});
    },
    onSuccess: () => {
      refetchNotifications();
    },
  });

  // Pin/unpin notification
  const togglePinMutation = useMutation({
    mutationFn: async ({ notificationId, pinned }: { notificationId: string; pinned: boolean }) => {
      return apiRequest("PATCH", `/api/notifications/${notificationId}/pin`, { pinned });
    },
    onSuccess: () => {
      refetchNotifications();
    },
  });

  const handleNotificationClick = (notification: any) => {
    if (notification.type === 'traffic-credentials') {
      const metadata = typeof notification.metadata === 'string' 
        ? JSON.parse(notification.metadata) 
        : notification.metadata;
      setSelectedTrafficCredentials(metadata);
      setTrafficModalOpen(true);
      setIsNotificationsOpen(false);
      
      // Mark as read
      if (!notification.read) {
        markReadMutation.mutate(notification.id);
      }
    }
  };

  const handlePinToggle = (e: React.MouseEvent, notification: any) => {
    e.stopPropagation();
    togglePinMutation.mutate({
      notificationId: notification.id,
      pinned: !notification.pinned,
    });
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMins = Math.floor(diffInMs / 60000);
    const diffInHours = Math.floor(diffInMs / 3600000);
    const diffInDays = Math.floor(diffInMs / 86400000);

    if (diffInMins < 1) return 'Just now';
    if (diffInMins < 60) return `${diffInMins} minute${diffInMins !== 1 ? 's' : ''} ago`;
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  };

  const unreadCount = notifications.filter((n: any) => !n.read).length;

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
      // Still redirect to landing page even if logout fails
      setLocation("/");
    }
  };

  return (
    <header className="bg-gradient-to-r from-slate-50 to-gray-50/80 border-b border-gray-200/60 sticky top-0 z-50 backdrop-blur-lg shadow-sm">
      <div className="mx-auto px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-8">
            <Link href="/dashboard">
              <button className="flex items-center space-x-3 bg-transparent border-0 cursor-pointer hover:opacity-90 transition-all duration-200" data-testid="link-logo">
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                  <FileText className="text-white h-4 w-4" />
                </div>
                <span className="text-lg font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  QuoteForce
                </span>
              </button>
            </Link>
          </div>

          {/* Main Navigation */}
          <nav className="hidden lg:flex items-center space-x-2">
            {navigationItems.map((item) => {
              const isActive = location === item.href || location.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative px-4 py-2 text-sm font-medium rounded-md transition-all duration-200",
                    isActive
                      ? "bg-white text-indigo-600 shadow-md hover:text-indigo-600 hover:bg-white"
                      : "text-gray-600 hover:text-gray-900 hover:bg-white/60"
                  )}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-full h-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-2">
            {/* Search */}
            <div className="hidden md:flex items-center relative">
              <Popover open={isSearchExpanded} onOpenChange={setIsSearchExpanded}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0 rounded-md text-gray-600 hover:text-gray-900 hover:bg-white/80 transition-colors"
                    data-testid="button-search"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[480px] p-0" align="end">
                  <div className="p-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Search quotes, clients, proposals..."
                        className="pl-9 h-10 bg-background border-border"
                        data-testid="input-search"
                        autoFocus
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      {isSearching && (
                        <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                      )}
                    </div>
                    
                    {/* Search Results */}
                    {searchResults.length > 0 ? (
                      <div className="mt-3 max-h-[300px] overflow-y-auto">
                        {searchResults.map((result) => (
                          <button
                            key={`${result.type}-${result.id}`}
                            onClick={() => handleSearchResultClick(result.url)}
                            className="w-full flex items-center gap-3 p-3 hover:bg-muted rounded-md text-left transition-colors"
                          >
                            <div className="flex-shrink-0">
                              {result.type === 'quote' && (
                                <FileText className="h-4 w-4 text-blue-500" />
                              )}
                              {result.type === 'proposal' && (
                                <FileText className="h-4 w-4 text-purple-500" />
                              )}
                              {result.type === 'client' && (
                                <Users className="h-4 w-4 text-green-500" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{result.title}</p>
                              <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                            </div>
                            <span className="text-xs text-muted-foreground capitalize">{result.type}</span>
                          </button>
                        ))}
                      </div>
                    ) : searchQuery.trim() && !isSearching ? (
                      <p className="text-sm text-muted-foreground mt-3 text-center py-4">
                        No results found for "{searchQuery}"
                      </p>
                    ) : !searchQuery.trim() ? (
                      <p className="text-xs text-muted-foreground mt-2">
                        Start typing to search across quotes, clients, and proposals
                      </p>
                    ) : null}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Notifications */}
            <Popover open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 p-0 rounded-md text-gray-600 hover:text-gray-900 hover:bg-white/80 transition-colors relative"
                  data-testid="button-notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center" data-testid="notification-badge">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[380px] p-0" align="end">
                <div className="p-4">
                  <h3 className="text-sm font-semibold mb-3">Notifications</h3>
                  <div className="space-y-3">
                    {sortedNotifications.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-4">No notifications</p>
                    ) : (
                      sortedNotifications.slice(0, 5).map((notification) => (
                        <div
                          key={notification.id}
                          className={cn(
                            "flex items-start gap-3 p-3 rounded-md hover:bg-primary/10 transition-colors cursor-pointer",
                            !notification.read && "bg-muted"
                          )}
                          onClick={() => handleNotificationClick(notification)}
                          data-testid={`notification-${notification.type}`}
                        >
                          <div className={cn(
                            "w-2 h-2 rounded-full flex-shrink-0 mt-1.5",
                            !notification.read ? "bg-primary" : "bg-gray-300"
                          )}></div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{notification.message}</p>
                            <p className="text-xs text-gray-400 mt-1">{formatTimestamp(notification.createdAt)}</p>
                          </div>
                          <button
                            onClick={(e) => handlePinToggle(e, notification)}
                            className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
                            data-testid={`button-pin-${notification.id}`}
                          >
                            {notification.pinned ? (
                              <Pin className="h-4 w-4 fill-current" />
                            ) : (
                              <PinOff className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  {sortedNotifications.length > 5 && (
                    <div className="mt-3 pt-3 border-t">
                      <button className="text-sm text-indigo-600 hover:text-indigo-700 font-medium w-full text-center">
                        View all notifications
                      </button>
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {/* Help */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-9 p-0 rounded-md text-gray-600 hover:text-gray-900 hover:bg-white/80 transition-colors"
                  data-testid="button-help"
                >
                  <HelpCircle className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[320px] p-0" align="end">
                <div className="p-4">
                  <h3 className="text-sm font-semibold mb-3">Help & Support</h3>
                  <div className="space-y-2">
                    <button className="w-full flex items-start gap-3 p-3 rounded-md hover:bg-gray-50 transition-colors text-left">
                      <FileText className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">Documentation</p>
                        <p className="text-xs text-gray-500 mt-0.5">Learn how to use QuoteForce</p>
                      </div>
                    </button>
                    <button className="w-full flex items-start gap-3 p-3 rounded-md hover:bg-gray-50 transition-colors text-left">
                      <Users className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">Contact Support</p>
                        <p className="text-xs text-gray-500 mt-0.5">Get help from our team</p>
                      </div>
                    </button>
                    <button className="w-full flex items-start gap-3 p-3 rounded-md hover:bg-gray-50 transition-colors text-left">
                      <LayoutTemplate className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">Quick Start Guide</p>
                        <p className="text-xs text-gray-500 mt-0.5">Get started in minutes</p>
                      </div>
                    </button>
                    <button className="w-full flex items-start gap-3 p-3 rounded-md hover:bg-gray-50 transition-colors text-left">
                      <Settings className="h-4 w-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">Keyboard Shortcuts</p>
                        <p className="text-xs text-gray-500 mt-0.5">Work faster with shortcuts</p>
                      </div>
                    </button>
                  </div>
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs text-gray-500 text-center">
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
                  className="h-9 px-3 text-sm font-medium rounded-md text-gray-700 hover:bg-white/80 hover:text-gray-900 transition-colors"
                  data-testid="button-user-menu"
                >
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center shadow-sm">
                      <span className="text-white text-xs font-semibold">
                        {user?.username?.charAt(0).toUpperCase() || "U"}
                      </span>
                    </div>
                    <span className="hidden md:inline">{user?.username || "User"}</span>
                    <ChevronDown className="h-4 w-4 text-gray-500 group-hover:text-gray-900" />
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

      {/* Traffic Login Modal */}
      {selectedTrafficCredentials && (
        <TrafficLoginModal
          isOpen={trafficModalOpen}
          onClose={() => setTrafficModalOpen(false)}
          credentials={selectedTrafficCredentials}
        />
      )}
    </header>
  );
}