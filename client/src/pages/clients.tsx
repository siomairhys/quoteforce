import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, MoreVertical, FileText, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClientSchema } from "@shared/schema";
import { z } from "zod";

const clientFormSchema = insertClientSchema.extend({
  userId: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  legalEntity: z.string().optional(),
  address: z.string().optional()
});

type ClientFormData = z.infer<typeof clientFormSchema>;

export default function ClientsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<any>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: clientsData, isLoading } = useQuery({
    queryKey: ["/api/clients"],
  });

  const { data: quotesData } = useQuery({
    queryKey: ["/api/quotes"],
  });

  const clients = (clientsData as any)?.clients || [];
  const quotes = (quotesData as any)?.quotes || [];

  // Get quotes for each client (sorted by creation date, most recent first)
  const getClientQuotes = (clientId: string) => {
    return quotes
      .filter((quote: any) => quote.clientId === clientId)
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  const form = useForm<ClientFormData>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      legalEntity: "",
      address: "",
    },
  });

  const createClientMutation = useMutation({
    mutationFn: async (data: ClientFormData) => {
      const response = await apiRequest("POST", "/api/clients", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Client created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating client", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ClientFormData> }) => {
      const response = await apiRequest("PUT", `/api/clients/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Client updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setIsDialogOpen(false);
      setEditingClient(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating client", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/clients/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Client deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error deleting client", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (data: ClientFormData) => {
    if (editingClient) {
      updateClientMutation.mutate({ id: editingClient.id, data });
    } else {
      createClientMutation.mutate(data);
    }
  };

  const openEditDialog = (client: any) => {
    setEditingClient(client);
    form.reset({
      name: client.name,
      email: client.email || "",
      phone: client.phone || "",
      company: client.company || "",
      legalEntity: client.legalEntity || "",
      address: client.address || "",
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingClient(null);
    form.reset();
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this client?")) {
      deleteClientMutation.mutate(id);
    }
  };

  const handleQuoteAgain = (clientId: string) => {
    navigate(`/quotes/new?clientId=${clientId}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
            Clients
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your client contacts and information
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90" data-testid="button-new-client">
            <Plus className="mr-2 h-4 w-4" />
            New Client
          </Button>
        </div>
      </div>

      <div>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="text-lg font-medium">Loading clients...</div>
                <div className="text-sm text-muted-foreground">Please wait while we fetch your clients.</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {clients.length === 0 ? (
                <div className="col-span-full text-center py-12">
                  <div className="text-lg font-medium mb-2">No clients yet</div>
                  <p className="text-muted-foreground mb-4">
                    Create your first client to start generating quotes
                  </p>
                  <Button onClick={openCreateDialog} data-testid="button-create-first-client">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Client
                  </Button>
                </div>
              ) : (
                clients.map((client: any) => {
                  const clientQuotes = getClientQuotes(client.id);
                  const recentQuote = clientQuotes[0]; // Most recent quote
                  
                  return (
                    <Card key={client.id} data-testid={`card-client-${client.id}`}>
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center justify-between">
                          <span data-testid={`text-client-name-${client.id}`}>{client.name}</span>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                data-testid={`button-client-menu-${client.id}`}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleQuoteAgain(client.id)}
                                data-testid={`menu-quote-again-${client.id}`}
                              >
                                <FileText className="mr-2 h-4 w-4" />
                                Quote Again
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openEditDialog(client)}
                                data-testid={`menu-edit-client-${client.id}`}
                              >
                                <Edit2 className="mr-2 h-4 w-4" />
                                Edit Client
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDelete(client.id)}
                                className="text-destructive focus:text-destructive"
                                data-testid={`menu-delete-client-${client.id}`}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Client
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {client.email && (
                          <div data-testid={`text-client-email-${client.id}`}>
                            <strong>Email:</strong> {client.email}
                          </div>
                        )}
                        {client.phone && (
                          <div data-testid={`text-client-phone-${client.id}`}>
                            <strong>Phone:</strong> {client.phone}
                          </div>
                        )}
                        {client.address && (
                          <div data-testid={`text-client-address-${client.id}`}>
                            <strong>Address:</strong>
                            <div className="whitespace-pre-line text-sm text-muted-foreground mt-1">
                              {client.address}
                            </div>
                          </div>
                        )}
                        
                        {/* Quote History */}
                        <div className="border-t pt-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-muted-foreground">
                              Quote History
                            </span>
                            <Badge variant="secondary" data-testid={`badge-quote-count-${client.id}`}>
                              {clientQuotes.length} quote{clientQuotes.length !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                          
                          {clientQuotes.length > 0 ? (
                            <div className="space-y-2">
                              {recentQuote && (
                                <div className="text-xs bg-muted/50 p-2 rounded" data-testid={`recent-quote-${client.id}`}>
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium">{recentQuote.number}</span>
                                    <Badge 
                                      variant={recentQuote.status === 'approved' ? 'default' : 'secondary'}
                                      className="text-xs"
                                    >
                                      {recentQuote.status}
                                    </Badge>
                                  </div>
                                  <div className="text-muted-foreground mt-1">
                                    {recentQuote.title} • ${recentQuote.total}
                                  </div>
                                  <div className="flex items-center text-muted-foreground mt-1">
                                    <Clock className="mr-1 h-3 w-3" />
                                    {new Date(recentQuote.createdAt).toLocaleDateString()}
                                  </div>
                                </div>
                              )}
                              
                              {clientQuotes.length > 1 && (
                                <div className="text-xs text-muted-foreground text-center">
                                  +{clientQuotes.length - 1} more quote{clientQuotes.length - 1 !== 1 ? 's' : ''}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-xs text-muted-foreground text-center py-2">
                              No quotes yet
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}
      </div>

      {/* Client Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingClient ? "Edit Client" : "New Client"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter contact name" 
                        {...field} 
                        data-testid="input-client-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Polaris Fashion Place" 
                        {...field} 
                        data-testid="input-client-company"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="legalEntity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Legal Entity (LLC/Corp)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., O'Connor Management, LLC" 
                        {...field} 
                        data-testid="input-client-legal-entity"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input 
                        type="email"
                        placeholder="Enter email address" 
                        {...field} 
                        data-testid="input-client-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter phone number" 
                        {...field} 
                        data-testid="input-client-phone"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter client address" 
                        {...field} 
                        rows={3}
                        data-testid="textarea-client-address"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createClientMutation.isPending || updateClientMutation.isPending}
                  data-testid="button-save-client"
                >
                  {editingClient ? "Update Client" : "Create Client"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}