import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "wouter";
import SignatureCanvas from "react-signature-canvas";
import {
  User,
  Building2,
  Bell,
  Lock,
  Save,
  Upload,
  Mail,
  Phone,
  MapPin,
  Key,
  Copy,
  CheckCircle2,
  ChevronRight,
  FileText,
  Eye,
  EyeOff,
  Crown,
  X,
  PenTool,
  Loader2,
  CreditCard
} from "lucide-react";
import { CheckoutModal } from "@/components/checkout-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PaymentProcessorCard } from "@/components/payment-processor-card";
import { ApiKeysConfigModal } from "@/components/api-keys-config-modal";


// API Key Display Component
function ApiKeyDisplay() {
  const { data: apiKeysData } = useQuery({
    queryKey: ["/api/api-keys"],
  });

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;
  const apiKeys = (apiKeysData as any)?.apiKeys || [];

  const displayKey = apiKeys.find((key: any) => key.isActive) || apiKeys[0];

  const [isKeyVisible, setIsKeyVisible] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const { toast } = useToast();

  const obscureKey = (key: string) => {
    if (!key) return "";
    const prefix = key.substring(0, 7);
    const suffix = key.substring(key.length - 4);
    return `${prefix}${"•".repeat(32)}${suffix}`;
  };

  const copyToClipboard = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(true);
    toast({ title: "API Key copied to clipboard" });
    setTimeout(() => setCopiedKey(false), 2000);
  };

  if (!displayKey) {
    return (
      <div className="text-sm text-muted-foreground">
        No API keys available. Visit the API Settings page to create one.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center space-x-2 mb-2">
          <span className="text-sm font-medium">API Key</span>
        </div>
        <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
          <div className="flex items-center space-x-3 flex-1">
            <Key className="h-4 w-4 text-primary" />
            <code className="text-sm font-mono">
              {isKeyVisible ? displayKey.key : obscureKey(displayKey.key)}
            </code>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsKeyVisible(!isKeyVisible)}
            >
              {isKeyVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyToClipboard(displayKey.key)}
            >
              {copiedKey ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
      <div className="flex justify-end">
        <Link href="/api-settings">
          <Button variant="link" className="text-primary p-0 h-auto">
            Manage all API keys →
          </Button>
        </Link>
      </div>
    </div>
  );
}

// Incodee PanelX Configuration Component
function PanelXConfiguration() {
  const [keyName, setKeyName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const { toast } = useToast();

  // Fetch current PanelX settings
  const { data: panelxData, isLoading } = useQuery<{
    keyName: string | null;
    baseUrl: string | null;
    isConfigured: boolean;
  }>({
    queryKey: ["/api/panelx-settings"],
  });

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data: { keyName: string; apiKey: string; baseUrl: string }) => {
      const response = await apiRequest("PUT", "/api/panelx-settings", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Incodee PanelX settings saved successfully" });
      setApiKey(""); // Clear the API key field after saving
      queryClient.invalidateQueries({ queryKey: ["/api/panelx-settings"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error saving settings",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/panelx-settings");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Incodee PanelX configuration removed" });
      setKeyName("");
      setApiKey("");
      setBaseUrl("");
      queryClient.invalidateQueries({ queryKey: ["/api/panelx-settings"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error removing configuration",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!keyName.trim()) {
      toast({
        title: "Name is required",
        description: "Please enter a name for your API key",
        variant: "destructive",
      });
      return;
    }
    if (!baseUrl.trim()) {
      toast({
        title: "Base URL is required",
        description: "Please enter your PanelX portal URL",
        variant: "destructive",
      });
      return;
    }
    if (!apiKey.trim() && !panelxData?.isConfigured) {
      toast({
        title: "API key is required",
        description: "Please enter your Incodee PanelX API key",
        variant: "destructive",
      });
      return;
    }
    saveMutation.mutate({ keyName: keyName.trim(), apiKey: apiKey.trim(), baseUrl: baseUrl.trim() });
  };

  // Initialize form with existing data
  useEffect(() => {
    if (panelxData?.keyName) {
      setKeyName(panelxData.keyName);
    }
    if (panelxData?.baseUrl) {
      setBaseUrl(panelxData.baseUrl);
    }
  }, [panelxData?.keyName, panelxData?.baseUrl]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          <h3 className="text-sm font-medium">Incodee PanelX</h3>
        </div>
        <div className="flex items-center justify-center p-4">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          <h3 className="text-sm font-medium">Incodee PanelX</h3>
        </div>
        {panelxData?.isConfigured && (
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <span className="text-xs text-green-600 font-medium">Connected</span>
          </div>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Configure your Incodee PanelX API key for centralized authentication across all your applications
      </p>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="panelx-base-url">Portal URL</Label>
          <Input
            id="panelx-base-url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://incodee-panelx.replit.app"
            data-testid="input-panelx-base-url"
          />
          <p className="text-xs text-muted-foreground">
            The URL of your Incodee PanelX portal
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="panelx-key-name">Name</Label>
          <Input
            id="panelx-key-name"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="e.g., Production Server"
            data-testid="input-panelx-key-name"
          />
          <p className="text-xs text-muted-foreground">
            A descriptive name to identify this API key
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="panelx-api-key">API Key</Label>
          <div className="relative">
            <Input
              id="panelx-api-key"
              type={showApiKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={panelxData?.isConfigured ? "••••••••••••••••" : "sk_your_api_key_here"}
              className="pr-10"
              data-testid="input-panelx-api-key"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3"
              onClick={() => setShowApiKey(!showApiKey)}
              data-testid="button-toggle-panelx-key-visibility"
            >
              {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {panelxData?.isConfigured 
              ? "Leave blank to keep the existing API key, or enter a new one to replace it"
              : "Your API key from Incodee PanelX (starts with sk_)"}
          </p>
        </div>

        <div className="flex gap-2 justify-end">
          {panelxData?.isConfigured && (
            <Button
              variant="outline"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="text-destructive hover:text-destructive"
              data-testid="button-delete-panelx-key"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Remove
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={saveMutation.isPending}
            data-testid="button-save-panelx-key"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {panelxData?.isConfigured ? "Update" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Subscription Card Component
function SubscriptionCard() {
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [checkoutTier, setCheckoutTier] = useState<"premium" | "vip" | null>(null);
  const { toast } = useToast();

  const { data: subscriptionData, isLoading } = useQuery({
    queryKey: ["/api/subscription"],
  });

  const subscription = subscriptionData as any;

  const updateSubscriptionMutation = useMutation({
    mutationFn: async (tier: string) => {
      const response = await apiRequest("PUT", "/api/subscription", { tier });
      return response.json();
    },
    onSuccess: (data: any) => {
      // Show custom message if provided (e.g., for cancellations)
      if (data.message) {
        toast({ 
          title: "Subscription updated",
          description: data.message,
        });
      } else {
        toast({ title: "Subscription updated successfully" });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/subscription"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      setIsUpgrading(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error updating subscription",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUpgrade = (tier: string) => {
    // If upgrading to premium or VIP, open checkout modal
    if (tier === "premium" || tier === "vip") {
      setCheckoutTier(tier);
    } else {
      // For free tier (downgrade), update directly
      updateSubscriptionMutation.mutate(tier);
    }
  };

  const getTierBadgeColor = (tier: string) => {
    switch (tier) {
      case "vip":
        return "bg-gradient-to-r from-yellow-500 to-amber-500 text-white";
      case "premium":
        return "bg-gradient-to-r from-blue-500 to-indigo-500 text-white";
      default:
        return "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const getTierName = (tier: string) => {
    switch (tier) {
      case "vip":
        return "VIP";
      case "premium":
        return "Premium";
      default:
        return "Free";
    }
  };

  const currentTier = subscription?.subscriptionTier || "free";

  const tiers = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      period: "forever",
      features: [
        "Up to 10 quotes per month",
        "Basic quote templates",
        "Email support",
        "1 user account",
      ],
    },
    {
      id: "premium",
      name: "Premium",
      price: "$29",
      period: "per month",
      features: [
        "Unlimited quotes",
        "Advanced templates",
        "Priority support",
        "Up to 5 users",
        "API access",
        "Custom branding",
      ],
    },
    {
      id: "vip",
      name: "VIP",
      price: "$99",
      period: "per month",
      features: [
        "Everything in Premium",
        "Unlimited users",
        "Dedicated support",
        "Custom integrations",
        "Advanced analytics",
        "White-label solution",
      ],
    },
  ];

  const getButtonText = (tierId: string) => {
    if (currentTier === tierId) {
      return "Current Plan";
    }
    
    // Determine if it's an upgrade or downgrade
    const tierOrder: { [key: string]: number } = { free: 0, premium: 1, vip: 2 };
    const currentTierLevel = tierOrder[currentTier] || 0;
    const targetTierLevel = tierOrder[tierId] || 0;
    
    if (targetTierLevel > currentTierLevel) {
      // Upgrading
      switch (tierId) {
        case "premium":
          return "Upgrade to Premium";
        case "vip":
          return "Upgrade to VIP";
        default:
          return "Select Plan";
      }
    } else {
      // Downgrading
      switch (tierId) {
        case "premium":
          return "Downgrade to Premium";
        case "free":
          return "Downgrade to Free";
        default:
          return "Select Plan";
      }
    }
  };

  const isButtonDisabled = (tierId: string) => {
    // Only disable the current plan
    return currentTier === tierId;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
          <CardDescription>Loading subscription information...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription</CardTitle>
        <CardDescription>
          Manage your subscription plan and billing
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Current Plan */}
          <div className="p-4 border rounded-lg bg-muted/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Plan</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getTierBadgeColor(currentTier)}`}>
                    {getTierName(currentTier)}
                  </span>
                  {subscription?.subscriptionEndDate && (
                    <span className="text-xs text-muted-foreground">
                      Valid until {new Date(subscription.subscriptionEndDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              {/* Cancel Subscription Button */}
              {currentTier !== "free" && subscription?.subscriptionAutoRenew !== false && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpgrade("free")}
                  disabled={updateSubscriptionMutation.isPending}
                  data-testid="button-cancel-subscription"
                >
                  Cancel Subscription
                </Button>
              )}
            </div>
          </div>

          {/* Cancellation or Pending Tier Change Notice */}
          {subscription?.subscriptionAutoRenew === false && subscription?.subscriptionEndDate && (
            <div className="p-4 border border-yellow-500/50 rounded-lg bg-yellow-500/10">
              <div className="flex items-start gap-3">
                <Bell className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  {subscription?.pendingSubscriptionTier ? (
                    <>
                      <p className="font-medium text-sm text-yellow-900 dark:text-yellow-100">
                        Subscription Change Scheduled
                      </p>
                      <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-1">
                        Your {getTierName(currentTier)} plan will remain active until {new Date(subscription.subscriptionEndDate).toLocaleDateString()}. 
                        After this date, you'll need to complete payment to activate your {getTierName(subscription.pendingSubscriptionTier)} subscription.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-medium text-sm text-yellow-900 dark:text-yellow-100">
                        Subscription Scheduled for Cancellation
                      </p>
                      <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-1">
                        Your {getTierName(currentTier)} plan will remain active until {new Date(subscription.subscriptionEndDate).toLocaleDateString()}. 
                        After this date, your account will be downgraded to the Free plan.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Upgrade Options */}
          <div>
            <h3 className="text-sm font-medium mb-4">Available Plans</h3>
            <div className="grid gap-4 md:grid-cols-3">
              {tiers.map((tier) => (
                <div
                  key={tier.id}
                  className={`p-4 border rounded-lg flex flex-col ${
                    currentTier === tier.id ? "border-primary bg-primary/5" : ""
                  }`}
                  data-testid={`subscription-tier-${tier.id}`}
                >
                  <div className="text-center mb-4">
                    <h4 className="font-semibold text-lg">{tier.name}</h4>
                    <div className="mt-2">
                      <span className="text-3xl font-bold">{tier.price}</span>
                      <span className="text-sm text-muted-foreground ml-1">/{tier.period}</span>
                    </div>
                  </div>
                  <ul className="space-y-2 mb-4 flex-grow">
                    {tier.features.map((feature, index) => (
                      <li key={index} className="text-sm flex items-start">
                        <CheckCircle2 className="h-4 w-4 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="w-full mt-auto"
                    variant={currentTier === tier.id ? "secondary" : "default"}
                    disabled={isButtonDisabled(tier.id) || updateSubscriptionMutation.isPending}
                    onClick={() => handleUpgrade(tier.id)}
                    data-testid={`button-upgrade-${tier.id}`}
                  >
                    {updateSubscriptionMutation.isPending ? "Processing..." : getButtonText(tier.id)}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
      
      {/* Checkout Modal */}
      {checkoutTier && (
        <CheckoutModal
          open={!!checkoutTier}
          onClose={() => setCheckoutTier(null)}
          tier={checkoutTier}
        />
      )}
    </Card>
  );
}

const userProfileSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  fullName: z.string().optional(),
  age: z.string().optional(),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => {
  return data.newPassword === data.confirmPassword;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const companyInfoSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  autoPopulateFromSection: z.boolean().optional(),
  logo: z.string().optional(),
  smtpHost: z.string().optional(),
  smtpPort: z.number().optional(),
  smtpSecure: z.boolean().optional(),
  smtpUser: z.string().optional(),
  smtpPassword: z.string().optional(),
  smtpFromEmail: z.string().email("Invalid email address").optional().or(z.literal("")),
  providerSignatureName: z.string().optional(),
  providerSignatureTitle: z.string().optional(),
  providerSignature: z.string().optional(),
});

type UserProfileFormData = z.infer<typeof userProfileSchema>;
type PasswordChangeFormData = z.infer<typeof passwordChangeSchema>;
type CompanyInfoFormData = z.infer<typeof companyInfoSchema>;

// Payment Processors Tab Component
function PaymentProcessorsTab() {
  const { toast } = useToast();
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [configModalProcessor, setConfigModalProcessor] = useState<"stripe" | "quickbooks" | "paypal">("stripe");

  // Fetch payment settings
  const { data: settingsData, isLoading } = useQuery<{
    settings: { stripeEnabled: boolean; quickbooksEnabled: boolean; paypalEnabled: boolean };
    availability: { stripe: boolean; quickbooks: boolean; paypal: boolean };
    hasStripeKeys: boolean;
    hasQuickbooksKeys: boolean;
    hasPaypalKeys: boolean;
  }>({
    queryKey: ["/api/payment-settings"],
  });

  // Mutation for updating payment settings
  const updateSettingsMutation = useMutation({
    mutationFn: async ({ processor, enabled }: { processor: string; enabled: boolean }) => {
      const payload = {
        stripeEnabled: processor === "stripe" ? enabled : undefined,
        quickbooksEnabled: processor === "quickbooks" ? enabled : undefined,
        paypalEnabled: processor === "paypal" ? enabled : undefined,
      };
      
      const response = await apiRequest("PUT", "/api/payment-settings", payload);
      const data = await response.json();
      
      return { data, processor, enabled };
    },
    onSuccess: ({ data, processor, enabled }) => {
      // Check for warnings
      const warnings = data.warnings;
      const processorWarning = warnings?.[processor as keyof typeof warnings];
      
      if (processorWarning) {
        toast({
          title: "Configuration Required",
          description: processorWarning,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Settings Updated",
          description: `${processor.charAt(0).toUpperCase() + processor.slice(1)} has been ${enabled ? "enabled" : "disabled"}.`,
        });
      }
      
      // Invalidate query to refetch
      queryClient.invalidateQueries({ queryKey: ["/api/payment-settings"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update payment settings",
        variant: "destructive",
      });
    },
  });

  const handleToggle = async (processor: "stripe" | "quickbooks" | "paypal", enabled: boolean) => {
    await updateSettingsMutation.mutateAsync({ processor, enabled });
  };

  const handleQuickBooksConnect = async () => {
    try {
      // Call backend to get OAuth URL
      const response = await apiRequest("GET", "/api/quickbooks/connect");
      const data = await response.json();
      
      if (!data.authUrl) {
        throw new Error("Failed to get QuickBooks authorization URL");
      }
      
      // Open OAuth popup
      const popup = window.open(
        data.authUrl,
        "QuickBooks Connection",
        "width=600,height=700,left=100,top=100"
      );
      
      // Check if popup was blocked
      if (!popup || popup.closed || typeof popup.closed === "undefined") {
        toast({
          title: "Popup Blocked",
          description: "Please allow popups for this site to connect to QuickBooks.",
          variant: "destructive",
        });
        return;
      }
      
      // Listen for postMessage from callback
      const handleMessage = (event: MessageEvent) => {
        // Validate origin - must be from our own domain
        if (event.origin !== window.location.origin) {
          return;
        }
        
        // Validate source - must be the popup window
        if (event.source !== popup) {
          return;
        }
        
        // Handle success
        if (event.data?.type === "quickbooks-connected" && event.data?.success) {
          // Refresh payment settings
          queryClient.invalidateQueries({ queryKey: ["/api/payment-settings"] });
          
          toast({
            title: "QuickBooks Connected",
            description: "QuickBooks has been connected successfully. You can now enable it to accept payments.",
          });
          
          // Close popup
          popup?.close();
          
          // Remove listener
          window.removeEventListener("message", handleMessage);
        }
        // Handle error
        else if (event.data?.type === "quickbooks-connected" && !event.data?.success) {
          toast({
            title: "Connection Failed",
            description: event.data?.error || "Failed to connect QuickBooks",
            variant: "destructive",
          });
          
          // Close popup
          popup?.close();
          
          // Remove listener
          window.removeEventListener("message", handleMessage);
        }
      };
      
      window.addEventListener("message", handleMessage);
      
      // Cleanup listener after 5 minutes
      setTimeout(() => {
        window.removeEventListener("message", handleMessage);
      }, 5 * 60 * 1000);
    } catch (error: any) {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect QuickBooks",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleQuickBooksDisconnect = async () => {
    try {
      await apiRequest("POST", "/api/quickbooks/disconnect");
      
      // Refresh payment settings
      queryClient.invalidateQueries({ queryKey: ["/api/payment-settings"] });
      
      toast({
        title: "QuickBooks Disconnected",
        description: "QuickBooks has been disconnected. OAuth tokens have been cleared.",
      });
    } catch (error: any) {
      toast({
        title: "Disconnection Failed",
        description: error.message || "Failed to disconnect QuickBooks",
        variant: "destructive",
      });
      throw error;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  const settings = settingsData?.settings || { stripeEnabled: false, quickbooksEnabled: false, paypalEnabled: false };
  const availability = settingsData?.availability || { stripe: false, quickbooks: false, paypal: false };
  const hasStripeKeys = settingsData?.hasStripeKeys || false;
  const hasQuickbooksKeys = settingsData?.hasQuickbooksKeys || false;
  const hasPaypalKeys = settingsData?.hasPaypalKeys || false;

  const handleConfigureKeys = (processor: "stripe" | "quickbooks" | "paypal") => {
    setConfigModalProcessor(processor);
    setConfigModalOpen(true);
  };

  const handleKeysConfigSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/payment-settings"] });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Payment Processors</CardTitle>
          <CardDescription>
            Configure which payment methods are available for your clients when paying quotes
          </CardDescription>
        </CardHeader>
      </Card>

      <PaymentProcessorCard
        processor="stripe"
        enabled={settings.stripeEnabled}
        available={availability.stripe}
        hasKeys={hasStripeKeys}
        onToggle={(enabled) => handleToggle("stripe", enabled)}
        onConfigureKeys={() => handleConfigureKeys("stripe")}
        warning={null}
      />

      <PaymentProcessorCard
        processor="quickbooks"
        enabled={settings.quickbooksEnabled}
        available={availability.quickbooks}
        hasKeys={hasQuickbooksKeys}
        onToggle={(enabled) => handleToggle("quickbooks", enabled)}
        onConnect={handleQuickBooksConnect}
        onDisconnect={handleQuickBooksDisconnect}
        onConfigureKeys={() => handleConfigureKeys("quickbooks")}
        warning={null}
      />

      <PaymentProcessorCard
        processor="paypal"
        enabled={settings.paypalEnabled}
        available={availability.paypal}
        hasKeys={hasPaypalKeys}
        onToggle={(enabled) => handleToggle("paypal", enabled)}
        onConfigureKeys={() => handleConfigureKeys("paypal")}
        warning={null}
      />

      <ApiKeysConfigModal
        open={configModalOpen}
        onOpenChange={setConfigModalOpen}
        processor={configModalProcessor}
        onSuccess={handleKeysConfigSuccess}
      />
    </div>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile");
  const [isEmailTemplateModalOpen, setIsEmailTemplateModalOpen] = useState(false);
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const providerSignatureRef = useRef<SignatureCanvas | null>(null);
  const [uploadedSignature, setUploadedSignature] = useState<string>("");
  const [emailTemplate, setEmailTemplate] = useState(
    `CLIENT / OWNER: {{client_name}} / {{client_company}}
PROPERTY: {{project_address}}
ATTENTION: {{client_contact}} / {{client_email}}
PROJECT TITLE: {{project_title}}
DATE OF ISSUE: {{issue_date}}
FORMAL QUOTATION / PROPOSAL: {{project_name}}

Executive Summary
We are pleased to submit this proposal for your consideration regarding the project: {{project_title}}.

Our objective is to provide a high-quality solution through our proven system and approach, ensuring long-term value and performance. Below is your Quotation Summary.

I. Project Scope
This proposal covers the comprehensive plan for:
Project: {{project_name}}
Scope Includes:
{{scope_item_1}}

{{scope_item_2}}

{{scope_item_3}}

III. Proposed Solution
System/Service: {{solution_name}}
Implementation Stages:
Stage 1: {{stage_1_details}}

Stage 2: {{stage_2_details}}

(Optional future stages as applicable)

IV. Project Logistics and Schedule
Target Start Date: {{start_date}}
Target Completion Date: {{completion_date}}
Dependencies: {{dependencies}}

V. Financial Summary
Total Project Quote: {{total_cost}}

VI. Quote Validity Notice
Please note that this quotation remains valid for 30 calendar days from the date of issuance. After this period, pricing and availability may vary and will require a new quotation request.

Validity Period: {{validity_period}}

Quotation Terms and Conditions

Validity Period
All quotations issued by {{company_name}} are valid for 30 days from the date of issuance unless otherwise stated. After this period, pricing, availability, and service terms may be subject to revision without prior notice.

Scope of Quotation
The quotation covers only the products and services explicitly listed. Any additional work, materials, or services requested beyond the original scope will require a separate quotation or change order.

Acceptance of Quote
Acceptance of a quotation must be made in writing (via email or online confirmation). Once accepted, the quotation becomes a binding agreement subject to {{company_name}}'s payment terms and project schedule.

Pricing and Taxes
All quoted prices are in {{currency}} and are exclusive of applicable taxes unless stated otherwise. Taxes, fees, and surcharges required by law will be added to the final invoice as applicable.

Payment Terms
Payment terms, including any required deposits or milestones, will be outlined in the final quotation or invoice. Failure to comply with the agreed payment schedule may result in delays or cancellation of the project.

Changes and Revisions
Any requested changes to scope, specifications, or timelines after acceptance of the quotation may result in adjusted pricing or extended delivery schedules. Revised quotes will be issued accordingly.

Delivery and Schedule
All timelines provided are estimates and subject to change based on material availability, site conditions, and client response times. {{company_name}} will make reasonable efforts to meet agreed schedules.

Cancellation
Cancellations after acceptance of the quotation may incur costs for materials, labor, or administrative fees already committed or incurred at the time of cancellation.

Liability
{{company_name}} shall not be liable for any indirect, incidental, or consequential damages arising from the use or delay of services. Liability is limited to the total amount paid by the client for the quoted services.

Governing Law
All quotations and subsequent agreements are governed by the laws of {{jurisdiction}}, and any disputes shall be subject to the exclusive jurisdiction of the courts in that region.

VII. Acceptance

AUTHORIZED AGENTS
The undersigned parties, as authorized agents of their respective companies, acknowledge that they have read, understood, and agree to the terms and conditions of this Agreement, including this Proposal with attached Terms and Conditions.

By signing below, both parties acknowledge agreement to the outlined scope, pricing, and terms.

PROVIDER / CONTRACTOR
Company: {{provider_company}}
Contact: {{provider_contact}} / {{provider_email}}
Signature: ___________________
Date: ___________________

CLIENT / OWNER
Company: {{client_company}}
Contact: {{client_contact}} / {{client_email}}
Signature: ___________________
Date: ___________________`
  );
  const { toast } = useToast();

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const user = (userData as any)?.user;
  const company = (companyData as any)?.company;

  // User Profile Form
  const userForm = useForm<UserProfileFormData>({
    resolver: zodResolver(userProfileSchema),
    defaultValues: {
      username: user?.username || "",
      email: user?.email || "",
      fullName: user?.fullName || "",
      age: user?.age?.toString() || "",
    },
  });

  // Password Change Form
  const passwordForm = useForm<PasswordChangeFormData>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Company Info Form
  const companyForm = useForm<CompanyInfoFormData>({
    resolver: zodResolver(companyInfoSchema),
    defaultValues: {
      name: company?.name || "",
      email: company?.email || "",
      phone: company?.phone || "",
      address: company?.address || "",
      city: company?.city || "",
      state: company?.state || "",
      postalCode: company?.postalCode || "",
      country: company?.country || "Philippines",
      autoPopulateFromSection: company?.autoPopulateFromSection ?? true,
      logo: company?.logo || "",
      smtpHost: company?.smtpHost || "",
      smtpPort: company?.smtpPort || 587,
      smtpSecure: company?.smtpSecure ?? false,
      smtpUser: company?.smtpUser || "",
      smtpPassword: company?.smtpPassword || "",
      smtpFromEmail: company?.smtpFromEmail || "",
      providerSignatureName: company?.providerSignatureName || "",
      providerSignatureTitle: company?.providerSignatureTitle || "",
      providerSignature: company?.providerSignature || "",
    },
  });

  // Update form when user data loads
  useEffect(() => {
    if (user) {
      userForm.reset({
        username: user.username || "",
        email: user.email || "",
        fullName: user.fullName || "",
        age: user.age?.toString() || "",
      });
    }
  }, [user, userForm]);

  // Load existing provider signature
  useEffect(() => {
    if (company?.providerSignature) {
      setUploadedSignature(company.providerSignature);
      if (providerSignatureRef.current) {
        providerSignatureRef.current.fromDataURL(company.providerSignature);
      }
    }
  }, [company?.providerSignature]);

  // Handle signature image upload
  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setUploadedSignature(base64String);
        companyForm.setValue('providerSignature', base64String);
        // Clear the drawn signature
        providerSignatureRef.current?.clear();
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle saving signature from modal
  const handleSaveSignatureFromModal = () => {
    if (providerSignatureRef.current && !providerSignatureRef.current.isEmpty()) {
      const signatureData = providerSignatureRef.current.toDataURL();
      setUploadedSignature(signatureData);
      companyForm.setValue('providerSignature', signatureData);
      setIsSignatureModalOpen(false);
      toast({
        title: "Signature added",
        description: "Your signature has been added. Don't forget to save!",
      });
    }
  };

  // Update form when company data loads
  useEffect(() => {
    if (company) {
      companyForm.reset({
        name: company.name || "",
        email: company.email || "",
        phone: company.phone || "",
        address: company.address || "",
        city: company.city || "",
        state: company.state || "",
        postalCode: company.postalCode || "",
        country: company.country || "Philippines",
        providerSignatureName: company.providerSignatureName || "",
        providerSignatureTitle: company.providerSignatureTitle || "",
        providerSignature: company.providerSignature || "",
        autoPopulateFromSection: company.autoPopulateFromSection ?? true,
        logo: company.logo || "",
        smtpHost: company.smtpHost || "",
        smtpPort: company.smtpPort || 587,
        smtpSecure: company.smtpSecure ?? false,
        smtpUser: company.smtpUser || "",
        smtpPassword: company.smtpPassword || "",
        smtpFromEmail: company.smtpFromEmail || "",
      });
    }
  }, [company, companyForm]);

  // Update user profile mutation
  const updateUserMutation = useMutation({
    mutationFn: async (data: UserProfileFormData) => {
      const response = await apiRequest("PUT", "/api/auth/profile", data);
      return response.json();
    },
    onSuccess: () => {
      // Show loading spinner for 0.5 seconds, then reload to show fresh data
      setTimeout(() => {
        window.location.reload();
      }, 500);
    },
    onError: (error: any) => {
      toast({
        title: "Error updating profile",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update password mutation
  const updatePasswordMutation = useMutation({
    mutationFn: async (data: PasswordChangeFormData) => {
      const response = await apiRequest("PUT", "/api/auth/profile", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Password changed successfully" });
      passwordForm.reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error changing password",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update company mutation
  const updateCompanyMutation = useMutation({
    mutationFn: async (data: CompanyInfoFormData) => {
      const response = await apiRequest("PUT", `/api/company/${company.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      // Show loading spinner for 0.5 seconds, then reload to show fresh data
      setTimeout(() => {
        window.location.reload();
      }, 500);
    },
    onError: (error: any) => {
      toast({
        title: "Error updating company information",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUserProfileSubmit = (data: UserProfileFormData) => {
    updateUserMutation.mutate(data);
  };

  const handlePasswordChangeSubmit = (data: PasswordChangeFormData) => {
    updatePasswordMutation.mutate(data);
  };

  const handleCompanyInfoSubmit = (data: CompanyInfoFormData) => {
    updateCompanyMutation.mutate(data);
  };

  return (
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground" data-testid="page-title">
            Settings
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your account settings and preferences
          </p>
        </div>

        {/* Settings Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="company" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Company</span>
            </TabsTrigger>
            <TabsTrigger value="processors" className="flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">Payments</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your personal details and account information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...userForm}>
                  <form onSubmit={userForm.handleSubmit(handleUserProfileSubmit)} className="space-y-6">
                    {/* Profile Picture */}
                    <div className="flex items-center space-x-6">
                      <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-2xl font-semibold">
                          {user?.username?.charAt(0).toUpperCase() || "U"}
                        </span>
                      </div>
                      <div className="flex-1">
                        <Button type="button" variant="outline" size="sm">
                          <Upload className="h-4 w-4 mr-2" />
                          Upload Photo
                        </Button>
                        <p className="text-xs text-muted-foreground mt-2">
                          JPG, PNG or GIF. Max size 2MB.
                        </p>
                      </div>
                    </div>

                    <Separator />

                    {/* Username */}
                    <FormField
                      control={userForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} className="pl-10" placeholder="Enter username" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Email */}
                    <FormField
                      control={userForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} type="email" className="pl-10" placeholder="Enter email" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Full Name */}
                    <FormField
                      control={userForm.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} className="pl-10" placeholder="Enter your full name" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Age */}
                    <FormField
                      control={userForm.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Age</FormLabel>
                          <FormControl>
                            <Input {...field} type="number" placeholder="Enter your age" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end">
                      <Button type="submit" disabled={updateUserMutation.isPending} data-testid="button-save-personal-info">
                        {updateUserMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4 mr-2" />
                        )}
                        {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Change Password Section */}
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>
                  Update your password to keep your account secure
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...passwordForm}>
                  <form onSubmit={passwordForm.handleSubmit(handlePasswordChangeSubmit)} className="space-y-6">
                    {/* Current Password */}
                    <FormField
                      control={passwordForm.control}
                      name="currentPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} type="password" className="pl-10" placeholder="Enter current password" data-testid="input-current-password" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* New Password */}
                    <FormField
                      control={passwordForm.control}
                      name="newPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>New Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} type="password" className="pl-10" placeholder="Enter new password" data-testid="input-new-password" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Confirm Password */}
                    <FormField
                      control={passwordForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm New Password</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} type="password" className="pl-10" placeholder="Confirm new password" data-testid="input-confirm-password" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end">
                      <Button type="submit" disabled={updatePasswordMutation.isPending} data-testid="button-change-password">
                        <Save className="h-4 w-4 mr-2" />
                        {updatePasswordMutation.isPending ? "Changing Password..." : "Change Password"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* API Keys Section */}
            <Card>
              <CardHeader>
                <CardTitle>API Integration</CardTitle>
                <CardDescription>
                  Manage your API keys for CRM integration
                </CardDescription>
              </CardHeader>
              <CardContent>
                {user?.subscriptionTier === "free" ? (
                  <div className="py-8 px-6 border rounded-lg bg-muted/30 text-center">
                    <div className="max-w-md mx-auto space-y-4">
                      <div className="flex justify-center">
                        <div className="p-3 bg-primary/10 rounded-full">
                          <Lock className="h-8 w-8 text-primary" />
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-2">API Access Locked</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Upgrade to Premium to access API integration features
                        </p>
                        <Link href="/settings">
                          <Button
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                            data-testid="button-upgrade-api"
                          >
                            <Crown className="h-4 w-4 mr-2" />
                            Upgrade to Premium
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      You can view and manage your API keys from the API Settings page. API keys are used to integrate QuoteForce with your CRM or other systems.
                    </p>
                    <ApiKeyDisplay />
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Subscription Section */}
            <SubscriptionCard />
          </TabsContent>

          {/* Company Tab */}
          <TabsContent value="company" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Company Information</CardTitle>
                <CardDescription>
                  Manage your company details that appear on quotes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...companyForm}>
                  <form onSubmit={companyForm.handleSubmit(handleCompanyInfoSubmit)} className="space-y-6">
                    {/* Auto-populate toggle */}
                    <FormField
                      control={companyForm.control}
                      name="autoPopulateFromSection"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
                          <div className="space-y-0.5">
                            <Label>Auto-populate FROM section</Label>
                            <p className="text-sm text-muted-foreground">
                              Automatically fill company information when creating new quotes
                            </p>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <Separator />

                    {/* Company Name */}
                    <FormField
                      control={companyForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name *</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input {...field} className="pl-10" placeholder="Enter company name" />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Company Logo */}
                    <FormField
                      control={companyForm.control}
                      name="logo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Logo</FormLabel>
                          <FormControl>
                            <div className="space-y-3">
                              {field.value && (
                                <div className="relative inline-block">
                                  <img 
                                    src={field.value} 
                                    alt="Company Logo" 
                                    className="max-w-[200px] max-h-[100px] object-contain border border-gray-200 rounded p-2"
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 p-0"
                                    onClick={() => {
                                      companyForm.setValue('logo', '');
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                              {!field.value && (
                                <label className="cursor-pointer flex items-center gap-2 px-4 py-2 border border-input rounded-md hover:bg-accent hover:text-accent-foreground transition-colors w-fit">
                                  <Upload className="h-4 w-4" />
                                  <span>Upload Company Logo</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const reader = new FileReader();
                                        reader.onloadend = () => {
                                          companyForm.setValue('logo', reader.result as string);
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Company Email */}
                      <FormField
                        control={companyForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Company Email</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input {...field} type="email" className="pl-10" placeholder="company@example.com" />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Company Phone */}
                      <FormField
                        control={companyForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input {...field} className="pl-10" placeholder="(555) 123-4567" />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Separator />

                    {/* Address */}
                    <FormField
                      control={companyForm.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Street Address</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                              <Textarea {...field} className="pl-10" placeholder="123 Business Street" rows={2} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* City */}
                      <FormField
                        control={companyForm.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="City" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* State */}
                      <FormField
                        control={companyForm.control}
                        name="state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State/Province</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="State" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Postal Code */}
                      <FormField
                        control={companyForm.control}
                        name="postalCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Postal Code</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="12345" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Country */}
                    <FormField
                      control={companyForm.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Philippines" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end">
                      <Button type="submit" disabled={updateCompanyMutation.isPending} data-testid="button-save-company-info">
                        {updateCompanyMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4 mr-2" />
                        )}
                        {updateCompanyMutation.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment Processors Tab */}
          <TabsContent value="processors" className="space-y-6">
            <PaymentProcessorsTab />
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Configure how you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Automated Email Generation - Clickable Option */}
                <div
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => setIsEmailTemplateModalOpen(true)}
                  data-testid="button-automated-email"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="space-y-0.5">
                      <Label className="cursor-pointer">Automated Email Generation</Label>
                      <p className="text-sm text-muted-foreground">
                        Configure email template for quote summaries
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive email updates about your quotes
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Quote Status Updates</Label>
                    <p className="text-sm text-muted-foreground">
                      Get notified when quote status changes
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>New Client Alerts</Label>
                    <p className="text-sm text-muted-foreground">
                      Notifications when new clients are added
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Weekly Summary</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive weekly summary of your activity
                    </p>
                  </div>
                  <Switch />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Marketing Updates</Label>
                    <p className="text-sm text-muted-foreground">
                      Updates about new features and improvements
                    </p>
                  </div>
                  <Switch />
                </div>

                <div className="flex justify-end pt-4">
                  <Button>
                    <Save className="h-4 w-4 mr-2" />
                    Save Preferences
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>
                  Manage your account security and sessions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Active Sessions</h3>
                  <div className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Current Session</p>
                        <p className="text-xs text-muted-foreground">Active now</p>
                      </div>
                      <Button variant="outline" size="sm">
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Two-Factor Authentication</h3>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable 2FA</Label>
                      <p className="text-sm text-muted-foreground">
                        Add an extra layer of security to your account
                      </p>
                    </div>
                    <Switch />
                  </div>
                </div>

                <Separator />

                <PanelXConfiguration />

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Email Configuration</h3>
                  <p className="text-sm text-muted-foreground">
                    Configure SMTP settings to send proposals directly to clients via email
                  </p>
                  <Form {...companyForm}>
                    <form className="space-y-4">
                      <FormField
                        control={companyForm.control}
                        name="smtpHost"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SMTP Host</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="smtp.gmail.com" data-testid="input-smtp-host" />
                            </FormControl>
                            <FormDescription>
                              Your email provider's SMTP server address
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={companyForm.control}
                          name="smtpPort"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>SMTP Port</FormLabel>
                              <FormControl>
                                <Input 
                                  {...field} 
                                  type="number" 
                                  placeholder="587" 
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 587)}
                                  value={field.value || 587}
                                  data-testid="input-smtp-port" 
                                />
                              </FormControl>
                              <FormDescription>
                                Usually 587 (TLS) or 465 (SSL)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={companyForm.control}
                          name="smtpSecure"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">Use SSL/TLS</FormLabel>
                                <FormDescription>
                                  Enable for port 465
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                  data-testid="switch-smtp-secure"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={companyForm.control}
                        name="smtpUser"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SMTP Username</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="your-email@example.com" data-testid="input-smtp-user" />
                            </FormControl>
                            <FormDescription>
                              Your email address or SMTP username
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={companyForm.control}
                        name="smtpPassword"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>SMTP Password</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                type="password" 
                                placeholder="••••••••" 
                                data-testid="input-smtp-password"
                              />
                            </FormControl>
                            <FormDescription>
                              Your email password or app-specific password
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={companyForm.control}
                        name="smtpFromEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>From Email Address</FormLabel>
                            <FormControl>
                              <Input {...field} type="email" placeholder="no-reply@yourcompany.com" data-testid="input-smtp-from" />
                            </FormControl>
                            <FormDescription>
                              The email address that will appear as the sender
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex justify-end">
                        <Button 
                          type="button" 
                          onClick={companyForm.handleSubmit(handleCompanyInfoSubmit)} 
                          disabled={updateCompanyMutation.isPending}
                          data-testid="button-save-email-config"
                        >
                          <Save className="h-4 w-4 mr-2" />
                          {updateCompanyMutation.isPending ? "Saving..." : "Save Email Settings"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <PenTool className="h-5 w-5" />
                    <h3 className="text-sm font-medium">Provider E-Signature Configuration</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Configure your signature details that will appear on provider/contractor signature sections in proposals
                  </p>
                  <Form {...companyForm}>
                    <form className="space-y-4">
                      <FormField
                        control={companyForm.control}
                        name="providerSignatureName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Provider Name</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                placeholder="e.g., John Doe" 
                                data-testid="input-provider-signature-name"
                              />
                            </FormControl>
                            <FormDescription>
                              The name that will appear on the provider signature line
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={companyForm.control}
                        name="providerSignatureTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Provider Title</FormLabel>
                            <FormControl>
                              <Input 
                                {...field} 
                                placeholder="e.g., President, Project Manager" 
                                data-testid="input-provider-signature-title"
                              />
                            </FormControl>
                            <FormDescription>
                              Your position or title in the company
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-2">
                        <Label>Provider Signature</Label>
                        
                        {/* Show uploaded/drawn signature preview if exists */}
                        {uploadedSignature ? (
                          <div className="border-2 border-gray-300 rounded-lg p-4 bg-white">
                            <img 
                              src={uploadedSignature} 
                              alt="Provider Signature" 
                              className="max-h-32 mx-auto"
                              data-testid="provider-signature-preview"
                            />
                          </div>
                        ) : (
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 bg-gray-50 text-center">
                            <PenTool className="h-12 w-12 mx-auto text-gray-400 mb-2" />
                            <p className="text-sm text-gray-500">No signature added yet</p>
                          </div>
                        )}

                        <div className="flex gap-2 flex-wrap">
                          {/* Draw signature button */}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-testid="button-draw-signature"
                            onClick={() => setIsSignatureModalOpen(true)}
                          >
                            <PenTool className="h-4 w-4 mr-2" />
                            Draw Signature
                          </Button>

                          {/* Upload button */}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-testid="button-upload-signature"
                            onClick={() => document.getElementById('signature-upload')?.click()}
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Image
                          </Button>
                          <input
                            id="signature-upload"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleSignatureUpload}
                          />

                          {/* Clear button - only show if signature exists */}
                          {uploadedSignature && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              data-testid="button-clear-provider-signature"
                              onClick={() => {
                                providerSignatureRef.current?.clear();
                                setUploadedSignature('');
                                companyForm.setValue('providerSignature', '');
                              }}
                            >
                              Clear Signature
                            </Button>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Draw your signature or upload an image. This will appear on all provider/contractor signature sections.
                        </p>
                      </div>

                      <div className="flex justify-end">
                        <Button 
                          type="button" 
                          onClick={() => {
                            // Save signature as base64 (from canvas if not uploaded)
                            if (!uploadedSignature && providerSignatureRef.current && !providerSignatureRef.current.isEmpty()) {
                              const signatureData = providerSignatureRef.current.toDataURL();
                              companyForm.setValue('providerSignature', signatureData);
                            }
                            // If uploadedSignature exists, it's already set in the form
                            companyForm.handleSubmit(handleCompanyInfoSubmit)();
                          }} 
                          disabled={updateCompanyMutation.isPending}
                          data-testid="button-save-provider-signature"
                        >
                          <Save className="h-4 w-4 mr-2" />
                          {updateCompanyMutation.isPending ? "Saving..." : "Save Provider Signature"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="text-sm font-medium">Account Actions</h3>
                  <div className="space-y-3">
                    <Button variant="outline" className="w-full justify-start">
                      <Lock className="h-4 w-4 mr-2" />
                      Download Account Data
                    </Button>
                    <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive">
                      Delete Account
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Signature Drawing Modal */}
        <Dialog open={isSignatureModalOpen} onOpenChange={setIsSignatureModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PenTool className="h-5 w-5 text-primary" />
                Draw Your Signature
              </DialogTitle>
              <DialogDescription>
                Use your mouse or touchpad to draw your signature in the canvas below. This will be saved and used on all proposals.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white" data-testid="signature-modal-canvas">
                <SignatureCanvas
                  ref={providerSignatureRef}
                  canvasProps={{
                    className: 'w-full h-64 cursor-crosshair',
                  }}
                />
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Draw your signature above using your mouse or touchpad
              </p>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  providerSignatureRef.current?.clear();
                }}
                data-testid="button-clear-modal-signature"
              >
                Clear
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSignatureModalOpen(false)}
                data-testid="button-cancel-modal-signature"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSaveSignatureFromModal}
                data-testid="button-save-modal-signature"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Signature
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Email Template Modal */}
        <Dialog open={isEmailTemplateModalOpen} onOpenChange={setIsEmailTemplateModalOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Automated Email Generation
              </DialogTitle>
              <DialogDescription>
                Customize the formal quotation/proposal template that will be sent to clients when they submit or confirm a quote request.
                Use double curly braces for placeholders (e.g., {"{{client_name}}"}, {"{{project_title}}"}).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="email-template">Email Template</Label>
                <Textarea
                  id="email-template"
                  data-testid="input-email-template"
                  value={emailTemplate}
                  onChange={(e) => setEmailTemplate(e.target.value)}
                  placeholder="Enter your formal quotation template..."
                  className="min-h-[400px] font-mono text-sm"
                />
                <div className="text-xs text-muted-foreground space-y-1">
                  <p className="font-medium">Available placeholders:</p>
                  <p>Client: {"{{client_name}}"}, {"{{client_company}}"}, {"{{client_contact}}"}, {"{{client_email}}"}</p>
                  <p>Project: {"{{project_title}}"}, {"{{project_name}}"}, {"{{project_address}}"}</p>
                  <p>Dates: {"{{issue_date}}"}, {"{{start_date}}"}, {"{{completion_date}}"}, {"{{validity_period}}"}</p>
                  <p>Scope: {"{{scope_item_1}}"}, {"{{scope_item_2}}"}, {"{{scope_item_3}}"}</p>
                  <p>Solution: {"{{solution_name}}"}, {"{{stage_1_details}}"}, {"{{stage_2_details}}"}</p>
                  <p>Financial: {"{{total_cost}}"}, {"{{currency}}"}, {"{{dependencies}}"}</p>
                  <p>Provider: {"{{provider_company}}"}, {"{{provider_contact}}"}, {"{{provider_email}}"}</p>
                  <p>Legal: {"{{company_name}}"}, {"{{jurisdiction}}"}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-sm font-medium">Preview (with sample data)</Label>
                <div className="border rounded-lg p-4 bg-muted/30 whitespace-pre-wrap text-sm max-h-[300px] overflow-y-auto">
                  {emailTemplate
                    .replace(/\{\{client_name\}\}/g, 'John Doe')
                    .replace(/\{\{client_company\}\}/g, 'ABC Corporation')
                    .replace(/\{\{client_contact\}\}/g, 'Jane Smith')
                    .replace(/\{\{client_email\}\}/g, 'jane@abccorp.com')
                    .replace(/\{\{project_title\}\}/g, 'Office Renovation Project')
                    .replace(/\{\{project_name\}\}/g, 'ABC Corp Office Renovation')
                    .replace(/\{\{project_address\}\}/g, '123 Business Ave, Suite 100')
                    .replace(/\{\{issue_date\}\}/g, new Date().toLocaleDateString())
                    .replace(/\{\{start_date\}\}/g, '2025-11-01')
                    .replace(/\{\{completion_date\}\}/g, '2025-12-15')
                    .replace(/\{\{validity_period\}\}/g, '30 days')
                    .replace(/\{\{scope_item_1\}\}/g, 'Complete interior renovation')
                    .replace(/\{\{scope_item_2\}\}/g, 'Electrical and lighting upgrades')
                    .replace(/\{\{scope_item_3\}\}/g, 'Furniture installation')
                    .replace(/\{\{solution_name\}\}/g, 'Turnkey Renovation Solution')
                    .replace(/\{\{stage_1_details\}\}/g, 'Demolition and preparation')
                    .replace(/\{\{stage_2_details\}\}/g, 'Construction and finishing')
                    .replace(/\{\{total_cost\}\}/g, '$75,000.00')
                    .replace(/\{\{currency\}\}/g, 'USD')
                    .replace(/\{\{dependencies\}\}/g, 'Client approval and permits')
                    .replace(/\{\{provider_company\}\}/g, company?.name || 'Your Company')
                    .replace(/\{\{provider_contact\}\}/g, user?.username || 'Provider Contact')
                    .replace(/\{\{provider_email\}\}/g, company?.email || 'provider@company.com')
                    .replace(/\{\{company_name\}\}/g, company?.name || 'Your Company')
                    .replace(/\{\{jurisdiction\}\}/g, 'State/Country')}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsEmailTemplateModalOpen(false)}
                data-testid="button-cancel-template"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  toast({ title: "Email template saved successfully" });
                  setIsEmailTemplateModalOpen(false);
                }}
                data-testid="button-save-template"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Template
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
  );
}