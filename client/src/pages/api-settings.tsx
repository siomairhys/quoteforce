
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Copy, Trash2, Key, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import ResponsiveLayout from "@/components/layout/responsive-layout";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ApiKey } from "@shared/schema";

export default function ApiSettingsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: apiKeysData, isLoading } = useQuery({
    queryKey: ["/api/api-keys"],
  });

  // Check if current user is admin
  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  // Fetch master API keys for admin users
  const { data: masterKeysData, isLoading: masterKeysLoading } = useQuery({
    queryKey: ["/api/admin/master-api-keys"],
    enabled: (userData as any)?.user?.role === "admin",
  });

  const apiKeys = (apiKeysData as any)?.apiKeys || [];
  const masterKeys = (masterKeysData as any)?.masterKeys || [];
  const isAdmin = (userData as any)?.user?.role === "admin";

  const createApiKeyMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest("POST", "/api/api-keys", { name });
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "API Key created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/api-keys"] });
      setIsCreateOpen(false);
      setNewKeyName("");
      // Auto-copy the new key
      copyToClipboard(data.apiKey.key);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating API key", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const generateDefaultKeyMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/api-keys/generate-default", {});
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Default API Key generated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/api-keys"] });
      // Auto-copy the new key
      copyToClipboard(data.apiKey.key);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error generating default API key", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const deleteApiKeyMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/api-keys/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "API Key deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/api-keys"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error deleting API key", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Master API key mutations
  const createMasterKeyMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest("POST", "/api/admin/master-api-keys", { name });
      return response.json();
    },
    onSuccess: (data) => {
      toast({ title: "Master API Key created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master-api-keys"] });
      // Auto-copy the new key
      copyToClipboard(data.masterKey.key);
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating master API key", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const toggleMasterKeyMutation = useMutation({
    mutationFn: async (keyId: string) => {
      const response = await apiRequest("PUT", `/api/admin/master-api-keys/${keyId}/toggle`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Master API key status updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/master-api-keys"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating master API key", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCreateKey = () => {
    if (!newKeyName.trim()) {
      toast({ 
        title: "Name required", 
        description: "Please enter a name for the API key",
        variant: "destructive" 
      });
      return;
    }
    createApiKeyMutation.mutate(newKeyName);
  };

  return (
    <ResponsiveLayout>
      <div className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">API Integration</h1>
              <p className="text-gray-500 mt-1">Manage API keys for CRM integration</p>
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90">
                  <Plus className="mr-2 h-4 w-4" />
                  Create API Key
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New API Key</DialogTitle>
                  <DialogDescription>
                    Create an API key to integrate with your CRM or other systems
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">API Key Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., Production CRM, Development"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                    />
                  </div>
                  <Button 
                    onClick={handleCreateKey} 
                    disabled={createApiKeyMutation.isPending}
                    className="w-full"
                  >
                    Create Key
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>API Documentation</CardTitle>
              <CardDescription>How to integrate with your CRM system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted border border-border rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-2">Endpoint</h3>
                <code className="text-sm bg-white px-2 py-1 rounded border">
                  POST {window.location.origin}/api/external/quotes
                </code>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Authentication</h3>
                <p className="text-sm text-gray-600 mb-2">Include your API key in the request header:</p>
                <code className="text-sm bg-gray-100 px-2 py-1 rounded block">
                  X-API-Key: your_api_key_here
                </code>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Request Body Example</h3>
                <pre className="text-sm bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "client": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "company": "Acme Corp"
  },
  "quote": {
    "title": "Website Development",
    "description": "E-commerce website",
    "taxRate": "10",
    "discountPercent": "5",
    "validUntil": "2024-12-31"
  },
  "lineItems": [
    {
      "description": "Frontend Development",
      "quantity": "40",
      "unitPrice": "75",
      "unit": "hours"
    }
  ]
}`}
                </pre>
              </div>
            </CardContent>
          </Card>

          {/* Master API Keys Section for Admin Users */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Master API Keys</CardTitle>
                <CardDescription>
                  Master API keys provide full access to all quotes from all users via external API endpoints
                </CardDescription>
              </CardHeader>
              <CardContent>
                {masterKeysLoading ? (
                  <p className="text-gray-500">Loading master keys...</p>
                ) : masterKeys.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No master API keys created yet</p>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button className="bg-primary hover:bg-primary/90" data-testid="button-create-master-key">
                          <Key className="mr-2 h-4 w-4" />
                          Create Master API Key
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Create Master API Key</DialogTitle>
                          <DialogDescription>
                            Master API keys bypass user-specific filtering and provide access to all quotes
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="master-key-name">Key Name</Label>
                            <Input
                              id="master-key-name"
                              placeholder="e.g., Production Master Key"
                              data-testid="input-master-key-name"
                            />
                          </div>
                          <Button
                            onClick={() => {
                              const nameInput = document.getElementById('master-key-name') as HTMLInputElement;
                              if (nameInput?.value) {
                                createMasterKeyMutation.mutate(nameInput.value);
                                nameInput.value = '';
                              }
                            }}
                            disabled={createMasterKeyMutation.isPending}
                            className="w-full bg-primary hover:bg-primary/90"
                            data-testid="button-submit-master-key"
                          >
                            {createMasterKeyMutation.isPending ? 'Creating...' : 'Create Master Key'}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {masterKeys.map((key: any) => (
                      <div key={key.id} className="flex items-center justify-between p-4 border rounded-lg bg-purple-50/50">
                        <div className="flex items-center space-x-4 flex-1">
                          <Key className="h-5 w-5 text-primary" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{key.name}</h4>
                              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                                Master Key
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-500 font-mono">
                              {key.key.substring(0, 20)}...{key.key.substring(key.key.length - 8)}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Created: {new Date(key.createdAt).toLocaleDateString()}
                              {key.lastUsedAt && ` • Last used: ${new Date(key.lastUsedAt).toLocaleDateString()}`}
                            </p>
                          </div>
                          <Badge variant={key.isActive ? "default" : "secondary"}>
                            {key.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(key.key)}
                            data-testid={`button-copy-key-${key.id}`}
                          >
                            {copiedKey === key.key ? (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleMasterKeyMutation.mutate(key.id)}
                            disabled={toggleMasterKeyMutation.isPending}
                            className={key.isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}
                            data-testid={`button-toggle-key-${key.id}`}
                          >
                            {key.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Your API Keys</CardTitle>
              <CardDescription>Manage your API keys for external integrations</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-gray-500">Loading...</p>
              ) : apiKeys.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No API keys created yet</p>
                  <Button
                    onClick={() => generateDefaultKeyMutation.mutate()}
                    disabled={generateDefaultKeyMutation.isPending}
                    className="bg-primary hover:bg-primary/90"
                  >
                    {generateDefaultKeyMutation.isPending ? "Generating..." : "Generate Default API Key"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {apiKeys.map((key: ApiKey) => (
                    <div key={key.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4 flex-1">
                        <Key className="h-5 w-5 text-primary" />
                        <div className="flex-1">
                          <h4 className="font-medium">{key.name}</h4>
                          <p className="text-sm text-gray-500 font-mono">
                            {key.key.substring(0, 20)}...
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Created: {new Date(key.createdAt).toLocaleDateString()}
                            {key.lastUsedAt && ` • Last used: ${new Date(key.lastUsedAt).toLocaleDateString()}`}
                          </p>
                        </div>
                        <Badge variant={key.isActive ? "default" : "secondary"}>
                          {key.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(key.key)}
                        >
                          {copiedKey === key.key ? (
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteApiKeyMutation.mutate(key.id)}
                          disabled={deleteApiKeyMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
