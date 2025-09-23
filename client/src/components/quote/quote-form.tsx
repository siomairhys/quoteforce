import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Edit2, Upload, Settings, FileText, Mail, Paperclip, Plus as AddIcon, Building2, Trash2, Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import LineItemEditor from "@/components/quote/line-item-editor";
import { QuoteWithDetails, Client } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const quoteFormSchema = z.object({
  number: z.string().min(1, "Quote number is required"),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  clientId: z.string().optional(),
  // Client details for inline creation
  clientName: z.string().optional(),
  clientEmail: z.string().optional(),
  clientPhone: z.string().optional(),
  clientAddress: z.string().optional(),
  clientCity: z.string().optional(),
  clientState: z.string().optional(),
  clientPostalCode: z.string().optional(),
  clientCountry: z.string().default("Philippines"),
  // Shipping fields
  hasShipping: z.boolean().default(false),
  shippedFromName: z.string().optional(),
  shippedFromCountry: z.string().optional(),
  shippedFromAddress: z.string().optional(),
  shippedFromCity: z.string().optional(),
  shippedFromState: z.string().optional(),
  shippedFromPostalCode: z.string().optional(),
  shippedToName: z.string().optional(),
  shippedToCountry: z.string().optional(),
  shippedToAddress: z.string().optional(),
  shippedToCity: z.string().optional(),
  shippedToState: z.string().optional(),
  shippedToPostalCode: z.string().optional(),
  shippedToSameAsClient: z.boolean().default(true),
  validUntil: z.string().optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  taxRate: z.string().default("0"),
});

type QuoteFormData = z.infer<typeof quoteFormSchema>;

interface QuoteFormProps {
  quote?: QuoteWithDetails;
  onSave: (quoteData: any, lineItems: any[]) => void;
  onSend: (quoteData: any, lineItems: any[]) => void;
  isLoading?: boolean;
}

export default function QuoteForm({ quote, onSave, onSend, isLoading }: QuoteFormProps) {
  const [lineItems, setLineItems] = useState<any[]>(quote?.lineItems || []);
  const [showShippingDetails, setShowShippingDetails] = useState(quote?.hasShipping || false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  // Extract clientId from URL params for "Quote Again" functionality
  const urlParams = new URLSearchParams(window.location.search);
  const clientIdFromUrl = urlParams.get('clientId');

  const { data: clientsData } = useQuery({
    queryKey: ["/api/clients"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const clients = (clientsData as any)?.clients || [];
  const company = (companyData as any)?.company;
  const { toast } = useToast();

  // Logo upload mutation
  const logoUploadMutation = useMutation({
    mutationFn: async (logoData: string) => {
      const response = await apiRequest("POST", "/api/company/logo", { logoData });
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Logo uploaded successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error uploading logo",
        description: error.message,
        variant: "destructive"
      });
    },
  });

  const form = useForm<QuoteFormData>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      number: quote?.number || "",
      title: quote?.title || "",
      description: quote?.description || "",
      clientId: quote?.clientId || clientIdFromUrl || "",
      clientName: quote?.client?.name || "",
      clientEmail: quote?.client?.email || "",
      clientPhone: quote?.client?.phone || "",
      clientAddress: quote?.client?.address || "",
      clientCity: quote?.client?.city || "",
      clientState: quote?.client?.state || "",
      clientPostalCode: quote?.client?.postalCode || "",
      clientCountry: quote?.client?.country || "Philippines",
      // Shipping fields
      hasShipping: quote?.hasShipping || false,
      shippedFromName: quote?.shippedFromName || "",
      shippedFromCountry: quote?.shippedFromCountry || "",
      shippedFromAddress: quote?.shippedFromAddress || "",
      shippedFromCity: quote?.shippedFromCity || "",
      shippedFromState: quote?.shippedFromState || "",
      shippedFromPostalCode: quote?.shippedFromPostalCode || "",
      shippedToName: quote?.shippedToName || "",
      shippedToCountry: quote?.shippedToCountry || "",
      shippedToAddress: quote?.shippedToAddress || "",
      shippedToCity: quote?.shippedToCity || "",
      shippedToState: quote?.shippedToState || "",
      shippedToPostalCode: quote?.shippedToPostalCode || "",
      shippedToSameAsClient: quote?.shippedToSameAsClient ?? true,
      validUntil: quote?.validUntil ? new Date(quote.validUntil).toISOString().split('T')[0] : "",
      terms: quote?.terms || "",
      notes: quote?.notes || "",
      taxRate: quote?.taxRate || "0",
    },
  });

  // Calculate totals
  const subtotal = lineItems.reduce((sum, item) => sum + parseFloat(item.total || "0"), 0);
  const taxRate = parseFloat(form.watch("taxRate") || "0");
  const taxAmount = subtotal * (taxRate / 100);
  const total = subtotal + taxAmount;

  const handleSave = (formData: QuoteFormData) => {
    // Validate that we have either clientId or client details
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const quoteData = {
      ...formData,
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      total: total.toString(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      // Include client data for automatic creation
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        city: formData.clientCity || "",
        state: formData.clientState || "",
        postalCode: formData.clientPostalCode || "",
        country: formData.clientCountry || "Philippines",
      } : null,
      // Include shipping data
      shippingData: showShippingDetails ? {
        hasShipping: formData.hasShipping,
        shippedFromName: formData.shippedFromName,
        shippedFromCountry: formData.shippedFromCountry,
        shippedFromAddress: formData.shippedFromAddress,
        shippedFromCity: formData.shippedFromCity,
        shippedFromState: formData.shippedFromState,
        shippedFromPostalCode: formData.shippedFromPostalCode,
        shippedToName: formData.shippedToName,
        shippedToCountry: formData.shippedToCountry,
        shippedToAddress: formData.shippedToAddress,
        shippedToCity: formData.shippedToCity,
        shippedToState: formData.shippedToState,
        shippedToPostalCode: formData.shippedToPostalCode,
        shippedToSameAsClient: formData.shippedToSameAsClient,
      } : null
    };
    onSave(quoteData, lineItems);
  };

  const handleSend = (formData: QuoteFormData) => {
    // Validate that we have either clientId or client details
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const quoteData = {
      ...formData,
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      total: total.toString(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      // Include client data for automatic creation
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        city: formData.clientCity || "",
        state: formData.clientState || "",
        postalCode: formData.clientPostalCode || "",
        country: formData.clientCountry || "Philippines",
      } : null,
      // Include shipping data
      shippingData: showShippingDetails ? {
        hasShipping: formData.hasShipping,
        shippedFromName: formData.shippedFromName,
        shippedFromCountry: formData.shippedFromCountry,
        shippedFromAddress: formData.shippedFromAddress,
        shippedFromCity: formData.shippedFromCity,
        shippedFromState: formData.shippedFromState,
        shippedFromPostalCode: formData.shippedFromPostalCode,
        shippedToName: formData.shippedToName,
        shippedToCountry: formData.shippedToCountry,
        shippedToAddress: formData.shippedToAddress,
        shippedToCity: formData.shippedToCity,
        shippedToState: formData.shippedToState,
        shippedToPostalCode: formData.shippedToPostalCode,
        shippedToSameAsClient: formData.shippedToSameAsClient,
      } : null
    };
    onSend(quoteData, lineItems);
  };

  // Handle logo file upload
  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a JPEG, PNG, GIF, or WebP image",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (2MB limit)
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 2MB",
        variant: "destructive"
      });
      return;
    }

    // Convert to base64 and upload
    setIsUploadingLogo(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      logoUploadMutation.mutate(result);
      setIsUploadingLogo(false);
    };
    reader.onerror = () => {
      toast({
        title: "Error reading file",
        description: "Failed to read the selected file",
        variant: "destructive"
      });
      setIsUploadingLogo(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Form {...form}>
        <div className="max-w-6xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Quote</h1>
            <p className="text-gray-600">Build professional quotes with detailed line items and client information</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content - Left Column */}
            <div className="lg:col-span-2 space-y-8">

              {/* Quote Details */}
              <Card className="shadow-sm border-0 bg-white">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl text-gray-900 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600" />
                    Quote Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="number"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Quote Number</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="QT-2024-001"
                              className="h-11 border-gray-200 focus:border-blue-500"
                              data-testid="input-quote-number"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="validUntil"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Valid Until</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              className="h-11 border-gray-200 focus:border-blue-500"
                              data-testid="input-valid-until"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Quote Title <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Website Development Project"
                            className="h-11 border-gray-200 focus:border-blue-500"
                            data-testid="input-quote-name"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Brief description of the project or service..."
                            rows={3}
                            className="border-gray-200 focus:border-blue-500 resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Client Information */}
              <Card className="shadow-sm border-0 bg-white">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl text-gray-900 flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-blue-600" />
                    Client Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">
                          Select Existing Client
                        </FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} data-testid="select-client">
                          <FormControl>
                            <SelectTrigger className="h-11 border-gray-200 focus:border-blue-500">
                              <SelectValue placeholder="Choose a client or create new..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map((client: Client) => (
                              <SelectItem key={client.id} value={client.id}>
                                <div className="flex flex-col">
                                  <span className="font-medium">{client.name}</span>
                                  <span className="text-sm text-gray-500">{client.email}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <Separator className="w-full" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-gray-500">Or create new client</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Client Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Client or Company Name"
                              className="h-11 border-gray-200 focus:border-blue-500"
                              data-testid="input-client-name"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="clientEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="client@example.com"
                              className="h-11 border-gray-200 focus:border-blue-500"
                              data-testid="input-client-email"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="clientPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">Phone</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="+63 912 345 6789"
                              className="h-11 border-gray-200 focus:border-blue-500"
                              data-testid="input-client-phone"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="clientCity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">City</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Manila"
                              className="h-11 border-gray-200 focus:border-blue-500"
                              data-testid="input-client-city"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="clientAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">Address</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Street address"
                            className="h-11 border-gray-200 focus:border-blue-500"
                            data-testid="input-client-address"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Line Items */}
              <Card className="shadow-sm border-0 bg-white">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl text-gray-900 flex items-center gap-2">
                      <Calculator className="h-5 w-5 text-blue-600" />
                      Services & Products
                    </CardTitle>
                    <Button
                      type="button"
                      onClick={() => setLineItems([...lineItems, {
                        description: '',
                        details: '',
                        quantity: '1',
                        unitPrice: '0',
                        total: '0',
                        unit: 'ea',
                        sortOrder: lineItems.length
                      }])}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      data-testid="button-add-line-item"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Item
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {lineItems.length === 0 ? (
                    <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg">
                      <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No items added yet</h3>
                      <p className="text-gray-500 mb-4">Add your first service or product to get started</p>
                      <Button
                        type="button"
                        onClick={() => setLineItems([{
                          description: '',
                          details: '',
                          quantity: '1',
                          unitPrice: '0',
                          total: '0',
                          unit: 'ea',
                          sortOrder: 0
                        }])}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Item
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {lineItems.map((item, index) => (
                        <div key={index} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                            <div className="md:col-span-2">
                              <Label className="text-sm font-medium text-gray-700 mb-2 block">Service/Product</Label>
                              <Input
                                placeholder="Service or product name"
                                value={item.description}
                                onChange={(e) => {
                                  const updatedItems = [...lineItems];
                                  updatedItems[index].description = e.target.value;
                                  setLineItems(updatedItems);
                                }}
                                className="h-10 border-gray-200 focus:border-blue-500 bg-white"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-gray-700 mb-2 block">Quantity</Label>
                              <Input
                                type="number"
                                placeholder="1"
                                value={item.quantity}
                                onChange={(e) => {
                                  const updatedItems = [...lineItems];
                                  updatedItems[index].quantity = e.target.value;
                                  updatedItems[index].total = (parseFloat(e.target.value) * parseFloat(item.unitPrice)).toString();
                                  setLineItems(updatedItems);
                                }}
                                className="h-10 border-gray-200 focus:border-blue-500 bg-white"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-gray-700 mb-2 block">Unit Price</Label>
                              <Input
                                type="number"
                                placeholder="0.00"
                                value={item.unitPrice}
                                onChange={(e) => {
                                  const updatedItems = [...lineItems];
                                  updatedItems[index].unitPrice = e.target.value;
                                  updatedItems[index].total = (parseFloat(item.quantity) * parseFloat(e.target.value)).toString();
                                  setLineItems(updatedItems);
                                }}
                                className="h-10 border-gray-200 focus:border-blue-500 bg-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="md:col-span-2">
                              <Label className="text-sm font-medium text-gray-700 mb-2 block">Description</Label>
                              <Textarea
                                placeholder="Additional details..."
                                value={item.details}
                                onChange={(e) => {
                                  const updatedItems = [...lineItems];
                                  updatedItems[index].details = e.target.value;
                                  setLineItems(updatedItems);
                                }}
                                rows={2}
                                className="border-gray-200 focus:border-blue-500 bg-white resize-none"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-gray-700 mb-2 block">Total</Label>
                              <div className="h-10 px-3 py-2 border border-gray-200 rounded-md bg-gray-100 flex items-center text-sm font-medium">
                                ${parseFloat(item.total || "0").toFixed(2)}
                              </div>
                            </div>
                            <div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setLineItems(lineItems.filter((_, i) => i !== index))}
                                className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Remove
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Terms & Notes */}
              <Card className="shadow-sm border-0 bg-white">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl text-gray-900">Terms & Notes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="terms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">Terms & Conditions</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Payment terms, delivery conditions, etc..."
                            rows={4}
                            className="border-gray-200 focus:border-blue-500 resize-none"
                            data-testid="textarea-terms"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700">Internal Notes</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Private notes (not visible to client)"
                            rows={3}
                            className="border-gray-200 focus:border-blue-500 border-dashed resize-none"
                            data-testid="textarea-notes"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              {/* Quote Summary */}
              <Card className="shadow-sm border-0 bg-white sticky top-6">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg text-gray-900">Quote Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium" data-testid="display-subtotal">
                        ${subtotal.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Discount</span>
                        <Input
                          type="number"
                          placeholder="0"
                          className="w-12 h-6 text-xs text-center border-gray-200"
                          defaultValue="0"
                        />
                        <span className="text-xs text-gray-500">%</span>
                      </div>
                      <span className="font-medium">$0.00</span>
                    </div>

                    <div className="flex justify-between text-sm border-t pt-3">
                      <span className="text-gray-600">Sum without tax</span>
                      <span className="font-medium">${subtotal.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">Tax</span>
                        <FormField
                          control={form.control}
                          name="taxRate"
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger className="w-16 h-6 text-xs border-gray-200">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0">0%</SelectItem>
                                <SelectItem value="5">5%</SelectItem>
                                <SelectItem value="10">10%</SelectItem>
                                <SelectItem value="12">12%</SelectItem>
                                <SelectItem value="15">15%</SelectItem>
                                <SelectItem value="20">20%</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                      <span className="font-medium" data-testid="display-tax">
                        ${taxAmount.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between text-lg font-bold border-t-2 pt-3 border-gray-900">
                      <span>Total USD</span>
                      <span data-testid="display-total">${total.toFixed(2)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                      <div>
                        <div className="font-medium mb-1">Total cost</div>
                        <div>$0.00 (0.00%)</div>
                      </div>
                      <div>
                        <div className="font-medium mb-1">Total margin</div>
                        <div>${total.toFixed(2)} (100.00%)</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Actions */}
              <Card className="shadow-sm border-0 bg-white">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg text-gray-900">Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    type="button"
                    onClick={form.handleSubmit(handleSave)}
                    disabled={isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11"
                    data-testid="button-save-quote"
                  >
                    {isLoading ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Save Quote
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    onClick={form.handleSubmit(handleSend)}
                    disabled={isLoading}
                    variant="outline"
                    className="w-full h-11 border-green-200 text-green-700 hover:bg-green-50"
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Send to Client
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-11"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Preview Quote
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </Form>
    </div>
  );
}