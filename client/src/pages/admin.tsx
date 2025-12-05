import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { 
  Users, 
  FileText, 
  Settings, 
  TrendingUp, 
  CheckCircle, 
  XCircle, 
  Clock,
  Edit,
  Send,
  Eye,
  BarChart3,
  Shield,
  Key,
  Copy,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { QuoteWithDetails } from "@shared/schema";

interface PricingRule {
  id: string;
  name: string;
  category: string;
  basePrice: number;
  markup: number;
  isActive: boolean;
}

interface TierConfigCardProps {
  tier: any;
  onUpdate: (data: any) => void;
  isUpdating: boolean;
}

function TierConfigCard({ tier, onUpdate, isUpdating }: TierConfigCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTier, setEditedTier] = useState(tier);

  useEffect(() => {
    setEditedTier(tier);
  }, [tier]);

  const handleSave = () => {
    onUpdate({
      name: editedTier.name,
      price: editedTier.price,
      stripeProductId: editedTier.stripeProductId,
      quotesLimit: editedTier.quotesLimit,
      features: editedTier.features,
      isEnabled: editedTier.isEnabled,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedTier(tier);
    setIsEditing(false);
  };

  const addFeature = () => {
    setEditedTier({
      ...editedTier,
      features: [...editedTier.features, ""],
    });
  };

  const updateFeature = (index: number, value: string) => {
    const newFeatures = [...editedTier.features];
    newFeatures[index] = value;
    setEditedTier({ ...editedTier, features: newFeatures });
  };

  const removeFeature = (index: number) => {
    setEditedTier({
      ...editedTier,
      features: editedTier.features.filter((_: any, i: number) => i !== index),
    });
  };

  const getTierColor = (tierName: string) => {
    const colors: Record<string, { bg: string; border: string; text: string }> = {
      free: { bg: "bg-gray-100", border: "border-gray-300", text: "text-gray-800" },
      premium: { bg: "bg-blue-100", border: "border-blue-300", text: "text-blue-800" },
      vip: { bg: "bg-purple-100", border: "border-purple-300", text: "text-purple-800" },
    };
    return colors[tierName.toLowerCase()] || colors.free;
  };

  const color = getTierColor(tier.tier);

  return (
    <Card className={`${isEditing ? 'ring-2 ring-primary' : ''}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Badge className={`${color.bg} ${color.border} ${color.text}`} variant="outline">
            {tier.name}
          </Badge>
          {!isEditing && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(true)}
              data-testid={`button-edit-tier-${tier.tier}`}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isEditing ? (
          <>
            <div>
              <Label htmlFor={`tier-name-${tier.tier}`} className="text-sm font-medium">
                Tier Name
              </Label>
              <Input
                id={`tier-name-${tier.tier}`}
                value={editedTier.name}
                onChange={(e) => setEditedTier({ ...editedTier, name: e.target.value })}
                data-testid={`input-tier-name-${tier.tier}`}
              />
            </div>

            <div>
              <Label htmlFor={`tier-price-${tier.tier}`} className="text-sm font-medium">
                Price ($/month)
              </Label>
              <Input
                id={`tier-price-${tier.tier}`}
                type="number"
                step="1"
                min="0"
                value={editedTier.price}
                onChange={(e) => setEditedTier({ ...editedTier, price: e.target.value })}
                data-testid={`input-tier-price-${tier.tier}`}
              />
            </div>

            <div>
              <Label htmlFor={`tier-stripe-product-id-${tier.tier}`} className="text-sm font-medium">
                Stripe Product ID
              </Label>
              <Input
                id={`tier-stripe-product-id-${tier.tier}`}
                type="text"
                placeholder="prod_xxxxx"
                value={editedTier.stripeProductId || ''}
                onChange={(e) => setEditedTier({ ...editedTier, stripeProductId: e.target.value })}
                data-testid={`input-tier-stripe-product-id-${tier.tier}`}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Enter the Stripe Product ID from your Stripe dashboard
              </p>
            </div>

            <div>
              <Label htmlFor={`tier-quotes-${tier.tier}`} className="text-sm font-medium">
                Quotes per Month (-1 for unlimited)
              </Label>
              <Input
                id={`tier-quotes-${tier.tier}`}
                type="number"
                value={editedTier.quotesLimit}
                onChange={(e) => setEditedTier({ ...editedTier, quotesLimit: parseInt(e.target.value) })}
                data-testid={`input-tier-quotes-${tier.tier}`}
              />
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 block">Features</Label>
              <div className="space-y-2">
                {editedTier.features.map((feature: string, index: number) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      value={feature}
                      onChange={(e) => updateFeature(index, e.target.value)}
                      placeholder="Feature description"
                      data-testid={`input-tier-feature-${tier.tier}-${index}`}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFeature(index)}
                      data-testid={`button-remove-feature-${tier.tier}-${index}`}
                    >
                      <XCircle className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addFeature}
                  className="w-full"
                  data-testid={`button-add-feature-${tier.tier}`}
                >
                  Add Feature
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor={`tier-enabled-${tier.tier}`} className="text-sm font-medium">
                Enabled
              </Label>
              <Switch
                id={`tier-enabled-${tier.tier}`}
                checked={editedTier.isEnabled}
                onCheckedChange={(checked) => setEditedTier({ ...editedTier, isEnabled: checked })}
                data-testid={`switch-tier-enabled-${tier.tier}`}
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                onClick={handleSave}
                disabled={isUpdating}
                className="flex-1 bg-primary hover:bg-primary/90 text-white"
                data-testid={`button-save-tier-${tier.tier}`}
              >
                {isUpdating ? "Saving..." : "Save"}
              </Button>
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={isUpdating}
                className="flex-1"
                data-testid={`button-cancel-tier-${tier.tier}`}
              >
                Cancel
              </Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="text-3xl font-bold text-foreground">
                ${parseFloat(tier.price).toFixed(0)}<span className="text-sm text-muted-foreground">/month</span>
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Quotes per Month</p>
              <p className="font-semibold text-foreground">
                {tier.quotesLimit === -1 ? "Unlimited" : tier.quotesLimit}
              </p>
            </div>

            <div>
              <p className="text-sm text-muted-foreground mb-2">Features</p>
              <ul className="space-y-1">
                {tier.features.map((feature: string, index: number) => (
                  <li key={index} className="text-sm text-foreground flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-sm text-muted-foreground">Status</span>
              <Badge variant={tier.isEnabled ? "default" : "secondary"}>
                {tier.isEnabled ? "Enabled" : "Disabled"}
              </Badge>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PanelXSettingsCard() {
  const { toast } = useToast();
  const [baseUrl, setBaseUrl] = useState('');
  const [keyName, setKeyName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  const { data: panelxSettings, isLoading } = useQuery({
    queryKey: ["/api/admin/panelx-settings"],
  });

  useEffect(() => {
    if (panelxSettings) {
      setBaseUrl((panelxSettings as any).baseUrl || '');
      setKeyName((panelxSettings as any).keyName || '');
    }
  }, [panelxSettings]);

  const saveMutation = useMutation({
    mutationFn: async (data: { baseUrl: string; keyName: string; apiKey: string }) => {
      const response = await apiRequest("PUT", "/api/admin/panelx-settings", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "PanelX settings saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/panelx-settings"] });
      setApiKey('');
    },
    onError: (error: any) => {
      toast({
        title: "Error saving PanelX settings",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/admin/panelx-settings");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "PanelX settings removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/panelx-settings"] });
      setBaseUrl('');
      setKeyName('');
      setApiKey('');
    },
    onError: (error: any) => {
      toast({
        title: "Error removing PanelX settings",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const handleSave = () => {
    if (!baseUrl.trim()) {
      toast({ title: "Portal URL is required", variant: "destructive" });
      return;
    }
    if (!keyName.trim()) {
      toast({ title: "API key name is required", variant: "destructive" });
      return;
    }
    if (!(panelxSettings as any)?.isConfigured && !apiKey.trim()) {
      toast({ title: "API key is required for initial setup", variant: "destructive" });
      return;
    }
    saveMutation.mutate({ baseUrl, keyName, apiKey });
  };

  const isConfigured = (panelxSettings as any)?.isConfigured;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Key className="h-5 w-5 text-primary" />
          <CardTitle className="text-foreground">Incodee PanelX</CardTitle>
        </div>
        <CardDescription className="text-muted-foreground">
          Configure your Incodee PanelX API key for centralized authentication across all your applications
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">Loading...</div>
        ) : (
          <>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="panelx-base-url">Portal URL</Label>
                <Input
                  id="panelx-base-url"
                  type="url"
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
                  placeholder="QuoteForce"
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
                    placeholder={isConfigured ? "••••••••••••••••" : "sk_your_api_key_here"}
                    data-testid="input-panelx-api-key"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? <XCircle className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Your API key from Incodee PanelX (starts with sk_)
                  {isConfigured && " - Leave blank to keep existing key"}
                </p>
              </div>
            </div>

            {isConfigured && (
              <div className="flex items-center space-x-2 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span>PanelX authentication is configured and active</span>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="bg-primary hover:bg-primary/90 text-white"
                data-testid="button-save-panelx-settings"
              >
                {saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
              {isConfigured && (
                <Button
                  variant="outline"
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                  className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                  data-testid="button-remove-panelx-settings"
                >
                  {deleteMutation.isPending ? "Removing..." : "Remove Configuration"}
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminPanel() {
  const [location] = useLocation();
  const { toast } = useToast();
  const [selectedQuote, setSelectedQuote] = useState<QuoteWithDetails | null>(null);
  const [isEditingRule, setIsEditingRule] = useState(false);
  const [selectedRule, setSelectedRule] = useState<PricingRule | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [processingFeePercentage, setProcessingFeePercentage] = useState<string>('5.0');

  // Check if current user is admin
  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const user = (userData as any)?.user;

  if (!user || user.role !== "admin") {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-background">
        <div className="text-center">
          <Shield className="h-16 w-16 text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">You don't have permission to access the admin panel.</p>
          <Button 
            onClick={() => window.location.href = "/"}
            className="bg-primary hover:bg-primary/90"
          >
            Return to Home
          </Button>
        </div>
      </div>
    );
  }

  // Fetch all quotes for admin overview
  const { data: allQuotesData, isLoading: quotesLoading } = useQuery({
    queryKey: ["/api/admin/quotes"],
  });

  // Fetch pricing rules
  const { data: pricingRulesData, isLoading: rulesLoading } = useQuery({
    queryKey: ["/api/admin/pricing-rules"],
  });

  // Fetch all users
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/admin/users"],
  });

  // Fetch API keys
  const { data: apiKeysData } = useQuery({
    queryKey: ["/api/api-keys"],
  });

  // Fetch all subscriptions
  const { data: subscriptionsData, isLoading: subscriptionsLoading } = useQuery({
    queryKey: ["/api/admin/subscriptions"],
  });

  // Fetch subscription tiers configuration
  const { data: subscriptionTiersData, isLoading: tiersLoading } = useQuery({
    queryKey: ["/api/admin/subscription-tiers"],
  });

  // Fetch processing fee setting
  const { data: processingFeeData } = useQuery({
    queryKey: ["/api/admin/settings/processing_fee_percentage"],
  });

  // Update local state when processing fee data changes
  useEffect(() => {
    if ((processingFeeData as any)?.setting?.value) {
      setProcessingFeePercentage((processingFeeData as any).setting.value);
    }
  }, [processingFeeData]);

  const allQuotes = (allQuotesData as any)?.quotes || [];
  const pricingRules = (pricingRulesData as any)?.rules || [];
  const allUsers = (usersData as any)?.users || [];
  const apiKeys = (apiKeysData as any)?.apiKeys || [];
  const primaryApiKey = apiKeys.find((key: any) => key.isActive) || apiKeys[0];
  const allSubscriptions = (subscriptionsData as any)?.subscriptions || [];
  const subscriptionTiers = (subscriptionTiersData as any)?.tiers || [];

  const obscureKey = (key: string) => {
    if (!key) return "";
    const prefix = key.substring(0, 7);
    const suffix = key.substring(key.length - 4);
    return `${prefix}${"•".repeat(32)}${suffix}`;
  };

  const copyToClipboard = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(key);
    toast({ title: "API Key copied to clipboard" });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Update quote status mutation
  const updateQuoteStatusMutation = useMutation({
    mutationFn: async ({ quoteId, status }: { quoteId: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/admin/quotes/${quoteId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Quote status updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/quotes"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating quote status", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Create/Update pricing rule mutation
  const savePricingRuleMutation = useMutation({
    mutationFn: async (rule: Partial<PricingRule>) => {
      const method = rule.id ? "PUT" : "POST";
      const url = rule.id ? `/api/admin/pricing-rules/${rule.id}` : "/api/admin/pricing-rules";
      const response = await apiRequest(method, url, rule);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Pricing rule saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pricing-rules"] });
      setIsEditingRule(false);
      setSelectedRule(null);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error saving pricing rule", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest("DELETE", `/api/admin/users/${userId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "User deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setDeleteUserId(null);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error deleting user", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async (userData: { id: string; username: string; email: string; role: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/admin/users/${userData.id}`, {
        username: userData.username,
        email: userData.email,
        role: userData.role,
        isActive: userData.isActive
      });
      
      if (!response.ok) {
        let errorMessage = "Failed to update user";
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = await response.text() || errorMessage;
        }
        throw new Error(errorMessage);
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "User updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setEditingUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error updating user",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  // Update processing fee mutation
  const updateProcessingFeeMutation = useMutation({
    mutationFn: async (percentage: string) => {
      const response = await apiRequest("PUT", "/api/admin/settings/processing_fee_percentage", { value: percentage });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Processing fee updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings/processing_fee_percentage"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating processing fee",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  // Update subscription tier mutation
  const updateTierMutation = useMutation({
    mutationFn: async ({ tier, data }: { tier: string; data: any }) => {
      const response = await apiRequest("PUT", `/api/admin/subscription-tiers/${tier}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Subscription tier updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/subscription-tiers"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating subscription tier",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const handleStatusUpdate = (quoteId: string, status: string) => {
    updateQuoteStatusMutation.mutate({ quoteId, status });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: {
        className: "bg-gray-100 text-gray-800 border-gray-300"
      },
      pending: {
        className: "bg-yellow-100 text-yellow-800 border-yellow-300"
      },
      approved: {
        className: "bg-green-100 text-green-800 border-green-300"
      },
      paid: {
        className: "bg-emerald-100 text-emerald-800 border-emerald-400 font-semibold"
      },
      rejected: {
        className: "bg-red-100 text-red-800 border-red-300"
      }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || {
      className: "bg-gray-100 text-gray-800 border-gray-300"
    };

    return (
      <Badge variant="outline" className={config.className}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(parseFloat(amount.toString()));
  };

  // Determine which section to show based on the current path
  const getCurrentSection = () => {
    if (location === '/admin/quotes') return 'quotes';
    if (location === '/admin/users') return 'users';
    if (location === '/admin/subscriptions') return 'subscriptions';
    if (location === '/admin/pricing') return 'pricing';
    if (location === '/admin/settings') return 'settings';
    return 'overview';
  };

  const currentSection = getCurrentSection();

  const handleCancelEdit = () => {
    setEditingUser(null);
  };

  const handleSaveUserChanges = () => {
    if (editingUser) {
      updateUserMutation.mutate({
        id: editingUser.id,
        username: editingUser.username,
        email: editingUser.email,
        role: editingUser.role,
        isActive: editingUser.isActive
      });
    }
  };

  return (
    <div className="flex-1 p-6 space-y-6 bg-background min-h-screen">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <div className="flex items-center space-x-3">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">System Administration</h1>
            <p className="text-muted-foreground mt-2">Monitor quotes, manage users, pricing, and system settings</p>
          </div>
        </div>
      </div>

      {/* Overview Section */}
      {currentSection === 'overview' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Quotes</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{allQuotes.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Sent to Clients</CardTitle>
                <Send className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {allQuotes.filter((q: any) => q.status === 'pending').length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Approved</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {allQuotes.filter((q: any) => q.status === 'approved').length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  {formatCurrency(
                    allQuotes
                      .filter((q: any) => q.status === 'approved')
                      .reduce((sum: number, q: any) => sum + parseFloat(q.total || '0'), 0)
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Recent Quote Activity</CardTitle>
              <CardDescription className="text-muted-foreground">
                Latest quotes sent to clients and their approval status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {quotesLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading quotes...</div>
              ) : allQuotes.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No quotes available</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-muted-foreground">Quote #</TableHead>
                      <TableHead className="text-muted-foreground">Client</TableHead>
                      <TableHead className="text-muted-foreground">Amount</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead className="text-muted-foreground">Created</TableHead>
                      <TableHead className="text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...allQuotes]
                      .sort((a: any, b: any) => {
                        const dateA = new Date(a.updatedAt || a.createdAt).getTime();
                        const dateB = new Date(b.updatedAt || b.createdAt).getTime();
                        return dateB - dateA;
                      })
                      .slice(0, 5)
                      .map((quote: any) => (
                        <TableRow key={quote.id}>
                          <TableCell className="font-medium text-foreground">{quote.number}</TableCell>
                          <TableCell className="text-muted-foreground">{quote.client?.name || 'N/A'}</TableCell>
                          <TableCell className="text-muted-foreground">{formatCurrency(quote.total || 0)}</TableCell>
                          <TableCell>{getStatusBadge(quote.status)}</TableCell>
                          <TableCell className="text-muted-foreground">{new Date(quote.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => window.open(`/quotes/${quote.id}`, '_blank')}
                                className="border-primary text-primary hover:bg-primary hover:text-white"
                                data-testid={`button-view-quote-${quote.id}`}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Other sections would be shown based on currentSection */}
      {currentSection === 'quotes' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">All Quotes</CardTitle>
            <CardDescription className="text-muted-foreground">
              View all quotes sent to clients and track their status
            </CardDescription>
          </CardHeader>
          <CardContent>
            {quotesLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading quotes...</div>
            ) : allQuotes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No quotes found in the system</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-muted-foreground">Quote #</TableHead>
                    <TableHead className="text-muted-foreground">Client</TableHead>
                    <TableHead className="text-muted-foreground">Amount</TableHead>
                    <TableHead className="text-muted-foreground">Status</TableHead>
                    <TableHead className="text-muted-foreground">Created</TableHead>
                    <TableHead className="text-muted-foreground">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allQuotes.map((quote: any) => (
                    <TableRow key={quote.id}>
                      <TableCell className="font-medium text-foreground">{quote.number}</TableCell>
                      <TableCell className="text-muted-foreground">{quote.client?.name}</TableCell>
                      <TableCell className="text-muted-foreground">{formatCurrency(quote.total || 0)}</TableCell>
                      <TableCell>{getStatusBadge(quote.status)}</TableCell>
                      <TableCell className="text-muted-foreground">{new Date(quote.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setSelectedQuote(quote)}
                                className="border-primary text-primary hover:bg-primary hover:text-white"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Quote Details - {quote.number}</DialogTitle>
                              </DialogHeader>
                              {selectedQuote && selectedQuote.id === quote.id && (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <Label className="text-muted-foreground">Client</Label>
                                      <p className="font-medium">{quote.client?.name}</p>
                                    </div>
                                    <div>
                                      <Label className="text-muted-foreground">Email</Label>
                                      <p className="font-medium">{quote.client?.email}</p>
                                    </div>
                                    <div>
                                      <Label className="text-muted-foreground">Total Amount</Label>
                                      <p className="font-medium">{formatCurrency(quote.total || 0)}</p>
                                    </div>
                                    <div>
                                      <Label className="text-muted-foreground">Status</Label>
                                      <div>{getStatusBadge(quote.status)}</div>
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-muted-foreground">Line Items</Label>
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Description</TableHead>
                                          <TableHead className="text-right">Qty</TableHead>
                                          <TableHead className="text-right">Unit Price</TableHead>
                                          <TableHead className="text-right">Total</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {quote.lineItems?.map((item: any) => (
                                          <TableRow key={item.id}>
                                            <TableCell>{item.description}</TableCell>
                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>

                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {currentSection === 'users' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">User Management</CardTitle>
            <CardDescription className="text-muted-foreground">
              Manage user accounts and permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading users...</div>
            ) : allUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No users found in the system</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-muted-foreground">Username</TableHead>
                    <TableHead className="text-muted-foreground">Email</TableHead>
                    <TableHead className="text-muted-foreground">Role</TableHead>
                    <TableHead className="text-muted-foreground">Created</TableHead>
                    <TableHead className="text-muted-foreground">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allUsers.map((userItem: any) => (
                    <TableRow key={userItem.id}>
                      <TableCell className="font-medium text-foreground">{userItem.username}</TableCell>
                      <TableCell className="text-muted-foreground">{userItem.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={userItem.role === 'admin' ? 'bg-purple-100 text-purple-800 border-purple-300' : 'bg-primary/10 text-primary border-primary/20'}>
                          {userItem.role.charAt(0).toUpperCase() + userItem.role.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{new Date(userItem.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Dialog open={editingUser?.id === userItem.id} onOpenChange={(isOpen) => { if (!isOpen) setEditingUser(null); }}>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setEditingUser({...userItem})}
                              className="border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit User - {editingUser?.username}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                              <div className="space-y-2">
                                <Label>Username</Label>
                                <Input 
                                  value={editingUser?.username || ''} 
                                  onChange={(e) => setEditingUser({...editingUser, username: e.target.value})}
                                  onFocus={(e) => {
                                    // Prevent text selection on focus
                                    e.target.selectionStart = e.target.value.length;
                                    e.target.selectionEnd = e.target.value.length;
                                  }}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Email</Label>
                                <Input 
                                  value={editingUser?.email || ''} 
                                  onChange={(e) => setEditingUser({...editingUser, email: e.target.value})}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Role</Label>
                                <Select 
                                  value={editingUser?.role} 
                                  onValueChange={(value) => setEditingUser({...editingUser, role: value})}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select role" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="admin">Admin</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="flex items-center justify-between pt-2">
                                <div className="space-y-0.5">
                                  <Label>Account Status</Label>
                                  <p className="text-sm text-muted-foreground">
                                    Enable or disable user access
                                  </p>
                                </div>
                                <Switch 
                                  checked={editingUser?.isActive} 
                                  onCheckedChange={(checked) => setEditingUser({...editingUser, isActive: checked})} 
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button variant="outline" onClick={handleCancelEdit}>Cancel</Button>
                              <Button 
                                onClick={handleSaveUserChanges}
                                disabled={updateUserMutation.isPending}
                              >
                                {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {currentSection === 'subscriptions' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">Subscription Management</CardTitle>
            <CardDescription className="text-muted-foreground">
              Monitor all user subscriptions and revenue
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Revenue Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted/30 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
                <p className="text-2xl font-bold text-foreground" data-testid="text-total-revenue">
                  {formatCurrency(
                    allSubscriptions
                      .filter((sub: any) => sub.status === 'completed')
                      .reduce((sum: number, sub: any) => sum + parseFloat(sub.amount || '0'), 0)
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Active Subscribers</p>
                <p className="text-2xl font-bold text-foreground" data-testid="text-active-subscribers">
                  {allUsers.filter((u: any) => u.subscriptionTier !== 'free').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Transactions</p>
                <p className="text-2xl font-bold text-foreground" data-testid="text-total-transactions">
                  {allSubscriptions.filter((sub: any) => sub.status === 'completed').length}
                </p>
              </div>
            </div>

            {/* Subscriptions Table */}
            {subscriptionsLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading subscriptions...</div>
            ) : allSubscriptions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No subscriptions found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-muted-foreground">User</TableHead>
                    <TableHead className="text-muted-foreground">Email</TableHead>
                    <TableHead className="text-muted-foreground">Tier</TableHead>
                    <TableHead className="text-muted-foreground">Amount</TableHead>
                    <TableHead className="text-muted-foreground">Status</TableHead>
                    <TableHead className="text-muted-foreground">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allSubscriptions
                    .filter((sub: any) => sub.status === 'completed')
                    .map((subscription: any) => (
                      <TableRow key={subscription.id} data-testid={`row-subscription-${subscription.id}`}>
                        <TableCell className="font-medium text-foreground">
                          {subscription.user?.username || 'N/A'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {subscription.email}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline" 
                            className={
                              subscription.tier === 'vip' 
                                ? 'bg-purple-100 text-purple-800 border-purple-300' 
                                : subscription.tier === 'premium'
                                ? 'bg-blue-100 text-blue-800 border-blue-300'
                                : 'bg-gray-100 text-gray-800 border-gray-300'
                            }
                          >
                            {subscription.tier.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold text-foreground">
                          {formatCurrency(subscription.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">
                            {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(subscription.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            )}

            {/* Pricing Configuration Section */}
            <div className="mt-8 pt-8 border-t border-border">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-foreground mb-2">Subscription Tier Configuration</h3>
                <p className="text-sm text-muted-foreground">
                  Configure pricing, features, and limits for each subscription tier
                </p>
              </div>

              {tiersLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading tiers...</div>
              ) : (
                <div className="grid gap-6 md:grid-cols-3">
                  {subscriptionTiers.map((tier: any) => (
                    <TierConfigCard
                      key={tier.tier}
                      tier={tier}
                      onUpdate={(data) => updateTierMutation.mutate({ tier: tier.tier, data })}
                      isUpdating={updateTierMutation.isPending}
                    />
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {currentSection === 'pricing' && (
        <div className="space-y-6">
          {/* Processing Fee Configuration */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Processing Fee Configuration</CardTitle>
              <CardDescription className="text-muted-foreground">
                Set the processing fee percentage that will be added to quotes when clients pay
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 rounded-lg border border-border">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="processing-fee" className="text-sm font-medium">
                          Processing Fee Percentage
                        </Label>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="relative w-32">
                          <Input
                            id="processing-fee"
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={processingFeePercentage}
                            onChange={(e) => setProcessingFeePercentage(e.target.value)}
                            className="pr-8"
                            data-testid="input-processing-fee"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                            %
                          </span>
                        </div>
                        <Button
                          onClick={() => updateProcessingFeeMutation.mutate(processingFeePercentage)}
                          disabled={updateProcessingFeeMutation.isPending}
                          className="bg-primary hover:bg-primary/90 text-white"
                          data-testid="button-save-processing-fee"
                        >
                          {updateProcessingFeeMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        This percentage will be added on top of the quote amount when clients make payments. For example, a $1,000 quote with a 5% processing fee will charge the client $1,050.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Example Calculation */}
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-900">
                  <h4 className="font-semibold text-foreground mb-2 text-sm">Example Calculation</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Quote Amount:</span>
                      <span className="font-medium">$1,000.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Processing Fee ({processingFeePercentage}%):</span>
                      <span className="font-medium">
                        ${(1000 * (parseFloat(processingFeePercentage) / 100)).toFixed(2)}
                      </span>
                    </div>
                    <div className="h-px bg-border my-2"></div>
                    <div className="flex justify-between font-semibold text-foreground">
                      <span>Total Client Pays:</span>
                      <span>
                        ${(1000 + (1000 * (parseFloat(processingFeePercentage) / 100))).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing Rules Management */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-foreground">Pricing Rules</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Configure automated pricing rules and markup formulas
                  </CardDescription>
                </div>
                <Dialog open={isEditingRule} onOpenChange={setIsEditingRule}>
                  <DialogTrigger asChild>
                    <Button 
                      onClick={() => {
                        setSelectedRule(null);
                        setIsEditingRule(true);
                      }}
                      className="bg-primary hover:bg-primary/90 text-white"
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      New Pricing Rule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>
                        {selectedRule ? 'Edit Pricing Rule' : 'Create New Pricing Rule'}
                      </DialogTitle>
                    </DialogHeader>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const ruleData = {
                          id: selectedRule?.id,
                          name: formData.get('name') as string,
                          category: formData.get('category') as string,
                          basePrice: formData.get('basePrice') as string,
                          markup: formData.get('markup') as string,
                          isActive: formData.get('isActive') === 'on',
                        };
                        savePricingRuleMutation.mutate(ruleData);
                      }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Rule Name</Label>
                          <Input
                            id="name"
                            name="name"
                            defaultValue={selectedRule?.name || ''}
                            placeholder="e.g., Standard Labor Rate"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="category">Category</Label>
                          <Select
                            name="category"
                            defaultValue={selectedRule?.category || 'labor'}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="labor">Labor</SelectItem>
                              <SelectItem value="materials">Materials</SelectItem>
                              <SelectItem value="equipment">Equipment</SelectItem>
                              <SelectItem value="service">Service</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="basePrice">Base Price ($)</Label>
                          <Input
                            id="basePrice"
                            name="basePrice"
                            type="number"
                            step="0.01"
                            defaultValue={selectedRule?.basePrice || '0'}
                            placeholder="0.00"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="markup">Markup (%)</Label>
                          <Input
                            id="markup"
                            name="markup"
                            type="number"
                            step="0.01"
                            defaultValue={selectedRule?.markup || '0'}
                            placeholder="0.00"
                            required
                          />
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="isActive"
                          name="isActive"
                          defaultChecked={selectedRule?.isActive !== false}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        <Label htmlFor="isActive" className="font-normal">
                          Active (rule will be applied to quotes)
                        </Label>
                      </div>

                      <div className="flex justify-end gap-2 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setIsEditingRule(false);
                            setSelectedRule(null);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={savePricingRuleMutation.isPending}
                          className="bg-primary hover:bg-primary/90"
                        >
                          {savePricingRuleMutation.isPending ? 'Saving...' : 'Save Rule'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {rulesLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading pricing rules...</div>
              ) : pricingRules.length === 0 ? (
                <div className="text-center py-12">
                  <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No pricing rules yet</h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Create your first pricing rule to automate quote calculations
                  </p>
                  <Button
                    onClick={() => {
                      setSelectedRule(null);
                      setIsEditingRule(true);
                    }}
                    className="bg-primary hover:bg-primary/90 text-white"
                  >
                    Create First Rule
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-muted-foreground">Rule Name</TableHead>
                      <TableHead className="text-muted-foreground">Category</TableHead>
                      <TableHead className="text-muted-foreground">Base Price</TableHead>
                      <TableHead className="text-muted-foreground">Markup</TableHead>
                      <TableHead className="text-muted-foreground">Final Price</TableHead>
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead className="text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pricingRules.map((rule: any) => {
                      const basePrice = parseFloat(rule.basePrice || '0');
                      const markup = parseFloat(rule.markup || '0');
                      const finalPrice = basePrice * (1 + markup / 100);

                      return (
                        <TableRow key={rule.id}>
                          <TableCell className="font-medium text-foreground">{rule.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {rule.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{formatCurrency(basePrice)}</TableCell>
                          <TableCell className="text-muted-foreground">{markup}%</TableCell>
                          <TableCell className="font-medium text-green-600">{formatCurrency(finalPrice)}</TableCell>
                          <TableCell>
                            {rule.isActive ? (
                              <Badge className="bg-green-100 text-green-800 border-green-300">Active</Badge>
                            ) : (
                              <Badge variant="outline" className="bg-gray-100 text-gray-800 border-gray-300">Inactive</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedRule(rule);
                                  setIsEditingRule(true);
                                }}
                                className="border-primary text-primary hover:bg-primary hover:text-white"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Pricing Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Rules</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{pricingRules.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {pricingRules.filter((r: any) => r.isActive).length} active
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Markup</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  {pricingRules.length > 0
                    ? (pricingRules.reduce((sum: number, r: any) => sum + parseFloat(r.markup || '0'), 0) / pricingRules.length).toFixed(1)
                    : '0'}%
                </div>
                <p className="text-xs text-muted-foreground mt-1">Across all rules</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Categories</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  {new Set(pricingRules.map((r: any) => r.category)).size}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Unique categories</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {currentSection === 'settings' && (
        <div className="space-y-6">
          {/* General Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">General Settings</CardTitle>
              <CardDescription className="text-muted-foreground">
                Configure system-wide preferences and defaults
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="default-currency">Default Currency</Label>
                  <Select defaultValue="usd">
                    <SelectTrigger id="default-currency">
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="usd">USD ($)</SelectItem>
                      <SelectItem value="eur">EUR (€)</SelectItem>
                      <SelectItem value="gbp">GBP (£)</SelectItem>
                      <SelectItem value="cad">CAD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="default-tax-rate">Default Tax Rate (%)</Label>
                  <Input
                    id="default-tax-rate"
                    type="number"
                    step="0.01"
                    defaultValue="0"
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quote-validity">Quote Validity (days)</Label>
                  <Input
                    id="quote-validity"
                    type="number"
                    defaultValue="30"
                    placeholder="30"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quote-prefix">Quote Number Prefix</Label>
                  <Input
                    id="quote-prefix"
                    defaultValue="Q-"
                    placeholder="Q-"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  Save General Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Email Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Email Settings</CardTitle>
              <CardDescription className="text-muted-foreground">
                Configure email notifications and templates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Quote Approval Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Send email when quotes are approved
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Quote Rejection Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Send email when quotes are rejected
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>New Quote Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Notify admins when new quotes are submitted
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-email">Admin Email</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="admin@example.com"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  Save Email Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Security Settings</CardTitle>
              <CardDescription className="text-muted-foreground">
                Manage authentication and access control
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Require Strong Passwords</Label>
                    <p className="text-sm text-muted-foreground">
                      Enforce minimum 8 characters with mixed case and numbers
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">
                      Require 2FA for admin accounts
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
                  <Input
                    id="session-timeout"
                    type="number"
                    defaultValue="60"
                    placeholder="60"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max-login-attempts">Max Login Attempts</Label>
                  <Input
                    id="max-login-attempts"
                    type="number"
                    defaultValue="5"
                    placeholder="5"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  Save Security Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Incodee PanelX Settings */}
          <PanelXSettingsCard />

          {/* Backup & Maintenance */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Backup & Maintenance</CardTitle>
              <CardDescription className="text-muted-foreground">
                System backup and maintenance operations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Automatic Backups</Label>
                    <p className="text-sm text-muted-foreground">
                      Enable automated daily backups
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="backup-retention">Backup Retention (days)</Label>
                  <Input
                    id="backup-retention"
                    type="number"
                    defaultValue="30"
                    placeholder="30"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-white">
                    Create Backup Now
                  </Button>
                  <Button variant="outline" className="border-gray-600 text-gray-600 hover:bg-gray-600 hover:text-white">
                    View Backup History
                  </Button>
                </div>
              </div>

              <div className="border-t pt-6">
                <div className="space-y-2 mb-4">
                  <Label className="text-red-600">Danger Zone</Label>
                  <p className="text-sm text-muted-foreground">
                    These actions are irreversible and should be used with caution
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white">
                    Clear Cache
                  </Button>
                  <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white">
                    Reset System
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Integration */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">API Integration</CardTitle>
              <CardDescription className="text-muted-foreground">
                Manage your API keys for CRM integration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  You can view and manage your API keys from the API Settings page. API keys are used to integrate QuoteForce with your CRM or other systems.
                </p>
                {primaryApiKey ? (
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{primaryApiKey.name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <code className="flex-1 text-sm bg-muted px-3 py-2 rounded font-mono">
                        {obscureKey(primaryApiKey.key)}
                      </code>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(primaryApiKey.key)}
                      >
                        {copiedKey === primaryApiKey.key ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <a
                      href="/api-settings"
                      className="text-sm text-primary hover:underline inline-flex items-center"
                    >
                      Manage all API keys →
                    </a>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No API keys available. <a href="/api-settings" className="text-primary hover:underline">Create one</a>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* System Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">System Information</CardTitle>
              <CardDescription className="text-muted-foreground">
                View system status and version details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Version</Label>
                  <p className="font-medium">1.0.0</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Database</Label>
                  <p className="font-medium">PostgreSQL 14.5</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Environment</Label>
                  <p className="font-medium">Production</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Uptime</Label>
                  <p className="font-medium">7 days, 14 hours</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Total Users</Label>
                  <p className="font-medium">{allUsers.length}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Total Quotes</Label>
                  <p className="font-medium">{allQuotes.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}