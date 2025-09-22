import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Edit2, Upload, Settings, FileText, Mail, Paperclip, Plus as AddIcon, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import LineItemEditor from "@/components/quote/line-item-editor";
import { QuoteWithDetails, Client } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const quoteFormSchema = z.object({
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
    <div className="max-w-7xl mx-auto p-6 bg-gray-50 min-h-screen">
      <Form {...form}>
        {/* Header - Quote Creation Title */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Create New Quote</h1>
          <p className="text-sm text-gray-600 mt-1">Set up your quote details and line items</p>
        </div>

        {/* General Quote Details Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-medium">General Information</CardTitle>
            <p className="text-sm text-gray-600">Basic quote details and client information</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Client Selection Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Client <span className="text-orange-500">•</span>
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} data-testid="select-client">
                      <FormControl>
                        <SelectTrigger className="bg-white">
                          <SelectValue placeholder="Select or create client..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clients.map((client: Client) => (
                          <SelectItem key={client.id} value={client.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{client.name}</span>
                              <span className="text-xs text-gray-500">{client.email}</span>
                            </div>
                          </SelectItem>
                        ))}
                        <div className="border-t p-2">
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            className="w-full justify-start text-blue-600"
                            onClick={() => {
                              // TODO: Open inline client creation modal
                            }}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add new client
                          </Button>
                        </div>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Quote Name <span className="text-orange-500">•</span>
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter quote name..."
                        className="bg-white"
                        data-testid="input-quote-name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Quote Details Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">Quote Number</Label>
                <Input 
                  value={quote?.number || "Q-001"} 
                  disabled 
                  className="bg-gray-50 mt-1"
                  data-testid="input-quote-number"
                />
              </div>
              
              <div>
                <Label className="text-sm font-medium text-gray-700">Creation Date</Label>
                <Input 
                  type="date" 
                  defaultValue={new Date().toISOString().split('T')[0]}
                  className="bg-white mt-1"
                  data-testid="input-creation-date"
                />
              </div>

              <FormField
                control={form.control}
                name="validUntil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">Valid Until</FormLabel>
                    <FormControl>
                      <Input 
                        type="date"
                        className="bg-white"
                        data-testid="input-valid-until"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div>
                <Label className="text-sm font-medium text-gray-700">Currency</Label>
                <Select defaultValue="PHP" disabled>
                  <SelectTrigger className="bg-gray-50 mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PHP">PHP - Philippine Peso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Internal Fields Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
              <div>
                <Label className="text-sm font-medium text-gray-700">Status</Label>
                <Select defaultValue="draft">
                  <SelectTrigger className="bg-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">Pricing Method</Label>
                <Select defaultValue="service">
                  <SelectTrigger className="bg-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="service">Service Prices</SelectItem>
                    <SelectItem value="role">Role Prices</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <FormField
                control={form.control}
                name="taxRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">Tax Rate (%)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number"
                        placeholder="0"
                        className="bg-white"
                        data-testid="input-tax-rate"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Quote Line Items Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-medium flex items-center justify-between">
              <span>Services & Pricing</span>
              <Button 
                type="button" 
                variant="outline" 
                size="sm"
                onClick={() => setLineItems([...lineItems, { description: '', details: '', quantity: '1', unitPrice: '0', total: '0', unit: 'ea', sortOrder: lineItems.length }])}
                data-testid="button-add-line-item"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Line Item
              </Button>
            </CardTitle>
            <p className="text-sm text-gray-600">Define your products/services, pricing, and cost estimates</p>
          </CardHeader>
          <CardContent>
            {/* Line Items Table Header */}
            <div className="grid grid-cols-12 gap-2 pb-3 border-b border-gray-200 text-sm font-medium text-gray-700">
              <div className="col-span-4">Service / Product</div>
              <div className="col-span-1 text-center">Qty</div>
              <div className="col-span-1 text-right">Unit Price</div>
              <div className="col-span-1 text-right">Total</div>
              <div className="col-span-2">Cost & Provider</div>
              <div className="col-span-1 text-right">Margin</div>
              <div className="col-span-2">Internal Notes</div>
            </div>

            {/* Line Items */}
            <div className="space-y-3 mt-3">
              {lineItems.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-lg font-medium">No line items added yet</p>
                  <p className="text-sm">Add your first service or product to get started</p>
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => setLineItems([{ description: '', details: '', quantity: '1', unitPrice: '0', total: '0', unit: 'ea', sortOrder: 0 }])}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Item
                  </Button>
                </div>
              ) : (
                lineItems.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 p-3 bg-white border border-gray-200 rounded-lg">
                    {/* Service/Product Name */}
                    <div className="col-span-4">
                      <Input
                        placeholder="Service or product name..."
                        value={item.description}
                        onChange={(e) => {
                          const updatedItems = [...lineItems];
                          updatedItems[index].description = e.target.value;
                          setLineItems(updatedItems);
                        }}
                        className="font-medium mb-2"
                      />
                      <Textarea
                        placeholder="Additional details..."
                        value={item.details}
                        onChange={(e) => {
                          const updatedItems = [...lineItems];
                          updatedItems[index].details = e.target.value;
                          setLineItems(updatedItems);
                        }}
                        className="text-sm h-16 resize-none"
                      />
                    </div>

                    {/* Quantity & Unit */}
                    <div className="col-span-1">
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
                        className="text-center mb-2"
                      />
                      <Input
                        placeholder="ea"
                        value={item.unit}
                        onChange={(e) => {
                          const updatedItems = [...lineItems];
                          updatedItems[index].unit = e.target.value;
                          setLineItems(updatedItems);
                        }}
                        className="text-xs text-center"
                      />
                    </div>

                    {/* Unit Price */}
                    <div className="col-span-1">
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
                        className="text-right"
                      />
                    </div>

                    {/* Total */}
                    <div className="col-span-1">
                      <Input
                        type="number"
                        value={item.total}
                        disabled
                        className="text-right bg-gray-50 font-medium"
                      />
                    </div>

                    {/* Cost & Provider (Internal) */}
                    <div className="col-span-2">
                      <Input placeholder="Cost estimate..." className="mb-2 text-sm" />
                      <Select>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Provider type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="in-house">In-house</SelectItem>
                          <SelectItem value="outsourced">Outsourced</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Margin */}
                    <div className="col-span-1">
                      <Input placeholder="0%" className="text-right text-sm bg-gray-50" disabled />
                    </div>

                    {/* Internal Notes & Delete */}
                    <div className="col-span-2 flex items-start">
                      <Textarea placeholder="Internal notes..." className="text-sm h-16 resize-none mr-2" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-800 p-1 h-8 w-8"
                        onClick={() => setLineItems(lineItems.filter((_, i) => i !== index))}
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Client & Billing Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-medium">Client & Billing Information</CardTitle>
            <p className="text-sm text-gray-600">Client contact details and billing address</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-8">
              {/* Company Information (Read-only) */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center">
                  <Building2 className="h-4 w-4 mr-2" />
                  Your Business
                </h3>
            
            <div className="space-y-4">
              <Select disabled value="Philippines">
                <SelectTrigger className="w-full" data-testid="select-company-country">
                  <SelectValue placeholder="Philippines" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Philippines">Philippines</SelectItem>
                </SelectContent>
              </Select>
              
              <Input 
                value={company?.name || ""} 
                disabled 
                placeholder="Your Business Name (required)"
                className="bg-white"
                data-testid="input-company-name"
              />
              
              <div className="flex gap-2">
                <div className="flex items-center border rounded-md px-3 py-2 text-sm bg-gray-50 h-10 min-w-[80px]">
                  🇵🇭 +63
                </div>
                <Input 
                  value={company?.phone || ""} 
                  disabled 
                  className="bg-white"
                  data-testid="input-company-phone"
                />
              </div>
              
              <Input 
                value={company?.address || ""} 
                disabled 
                placeholder="Address (optional)"
                className="bg-white"
                data-testid="input-company-address"
              />
              
              <div className="grid grid-cols-2 gap-4">
                <Input 
                  value={company?.city || ""} 
                  disabled 
                  placeholder="City (optional)"
                  className="bg-white"
                  data-testid="input-company-city"
                />
                <Input 
                  value={company?.postalCode || ""} 
                  disabled 
                  placeholder="Postal Code / ZIP Code"
                  className="bg-white"
                  data-testid="input-company-postal"
                />
              </div>
              
              <Input 
                value={company?.state || ""} 
                disabled 
                placeholder="State (optional)"
                className="bg-white"
                data-testid="input-company-state"
              />
              
              <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                <Mail className="h-4 w-4" />
                <span>Add Email</span>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                <Plus className="h-4 w-4" />
                <span>Add Custom Fields</span>
              </div>
            </div>
          </div>

          {/* Billed To */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-300 pb-2">Billed To</h3>
            <p className="text-sm text-gray-500 mb-6">Client's Details</p>
            
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="clientCountry"
                render={({ field }) => (
                  <FormItem>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-white" data-testid="select-client-country">
                          <SelectValue placeholder="Philippines" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Philippines">Philippines</SelectItem>
                        <SelectItem value="United States">United States</SelectItem>
                        <SelectItem value="Canada">Canada</SelectItem>
                        <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                        <SelectItem value="Australia">Australia</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="clientName"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input 
                        placeholder="Client's Business Name (required)" 
                        {...field}
                        disabled={!!form.watch("clientId")}
                        className="bg-white"
                        data-testid="input-client-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <div className="flex items-center border rounded-md px-3 py-2 text-sm bg-white h-10 min-w-[80px]">
                  🇵🇭 +63
                </div>
                <FormField
                  control={form.control}
                  name="clientPhone"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          className="bg-white"
                          data-testid="input-client-phone"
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
                    <FormControl>
                      <Input 
                        placeholder="Address (optional)" 
                        {...field}
                        disabled={!!form.watch("clientId")}
                        className="bg-white"
                        data-testid="input-client-address"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="clientCity"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="City (optional)" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          className="bg-white"
                          data-testid="input-client-city"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="clientPostalCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="Postal Code / ZIP Code" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          className="bg-white"
                          data-testid="input-client-postal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="clientState"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input 
                        placeholder="State (optional)" 
                        {...field}
                        disabled={!!form.watch("clientId")}
                        className="bg-white"
                        data-testid="input-client-state"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                <Mail className="h-4 w-4" />
                <FormField
                  control={form.control}
                  name="clientEmail"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input 
                          type="email"
                          placeholder="Add Email" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          className="border-0 bg-transparent p-0"
                          data-testid="input-client-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                <Plus className="h-4 w-4" />
                <span>Add Custom Fields</span>
              </div>
            </div>
          </div>
            </div>
          </CardContent>
        </Card>

        {/* Shipping Details Checkbox */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Checkbox 
              id="shipping-details"
              checked={showShippingDetails}
              onCheckedChange={(checked) => setShowShippingDetails(checked === true)}
              data-testid="checkbox-shipping-details"
            />
            <Label htmlFor="shipping-details" className="text-gray-700 font-medium cursor-pointer">
              Add Shipping Details
            </Label>
          </div>
          
          {/* Shipping Details Form */}
          {showShippingDetails && (
            <div className="grid grid-cols-2 gap-8 mb-8 p-6 border border-gray-200 rounded-lg bg-gray-50">
              {/* Shipped From */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-300 pb-2">Shipped From</h3>
                <div className="space-y-4">
                  <div className="text-sm text-gray-600">Same as your business address</div>
                  
                  <Input 
                    placeholder="Business / Freelancer Name"
                    className="bg-white"
                    data-testid="input-shipped-from-name"
                  />
                  
                  <Select>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select Country" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Philippines">Philippines</SelectItem>
                      <SelectItem value="USA">United States</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Input 
                    placeholder="Address (optional)"
                    className="bg-white"
                    data-testid="input-shipped-from-address"
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      placeholder="City (optional)"
                      className="bg-white"
                      data-testid="input-shipped-from-city"
                    />
                    <Input 
                      placeholder="Postal Code / ZIP Code"
                      className="bg-white"
                      data-testid="input-shipped-from-postal"
                    />
                  </div>
                  
                  <Input 
                    placeholder="State (optional)"
                    className="bg-white"
                    data-testid="input-shipped-from-state"
                  />
                  
                  <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                    <Plus className="h-4 w-4" />
                    <span>Add More Fields</span>
                  </div>
                </div>
              </div>

              {/* Shipped To */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-300 pb-2">Shipped To</h3>
                <div className="space-y-4">
                  <Select>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select a Shipping Address" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="same-as-client">Same as client's address</SelectItem>
                      <SelectItem value="custom">Custom Address</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <div className="text-sm text-gray-600">Same as client's address</div>
                  
                  <Input 
                    placeholder="Client's business name"
                    className="bg-white"
                    data-testid="input-shipped-to-name"
                  />
                  
                  <Select>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select Country" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Philippines">Philippines</SelectItem>
                      <SelectItem value="USA">United States</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Input 
                    placeholder="Address (optional)"
                    className="bg-white"
                    data-testid="input-shipped-to-address"
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Input 
                      placeholder="City (optional)"
                      className="bg-white"
                      data-testid="input-shipped-to-city"
                    />
                    <Input 
                      placeholder="Postal Code / ZIP Code"
                      className="bg-white"
                      data-testid="input-shipped-to-postal"
                    />
                  </div>
                  
                  <Input 
                    placeholder="State (optional)"
                    className="bg-white"
                    data-testid="input-shipped-to-state"
                  />
                  
                  <div className="flex items-center gap-2 mb-4">
                    <Checkbox id="save-to-client" />
                    <Label htmlFor="save-to-client" className="text-sm text-gray-600">Save to client details</Label>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                    <Plus className="h-4 w-4" />
                    <span>Add More Fields</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Currency & VAT Configuration - Aligned Layout */}
          <div className="flex items-center justify-center gap-8 py-4">
            <Button
              type="button"
              variant="outline"
              className="text-purple-600 border-purple-200 flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              Configure VAT
            </Button>
            
            <div className="flex items-center gap-2">
              <Label className="text-sm text-gray-600 font-medium">Currency*</Label>
              <Select defaultValue="PHP">
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Philippine Peso(PHP, ₱)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PHP">Philippine Peso(PHP, ₱)</SelectItem>
                  <SelectItem value="USD">US Dollar(USD, $)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button
              type="button"
              variant="outline"
              className="text-purple-600 border-purple-200 flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              Edit Columns/Formulas
            </Button>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-4 bg-purple-600 text-white p-4 rounded-t-lg text-sm font-medium">
            <div className="col-span-3">Item</div>
            <div className="col-span-1">VAT Rate</div>
            <div className="col-span-1">Quantity</div>
            <div className="col-span-1">Rate</div>
            <div className="col-span-2">Amount</div>
            <div className="col-span-1">VAT</div>
            <div className="col-span-2">Total</div>
            <div className="col-span-1"></div>
          </div>
          
          {/* Table Row */}
          <div className="border border-t-0 rounded-b-lg">
            <div className="grid grid-cols-12 gap-4 p-4 items-center border-b">
              <div className="col-span-3">
                <Input 
                  placeholder="Item Name"
                  className="border-0 bg-transparent p-0 text-base"
                  defaultValue="Item Name"
                  data-testid="input-item-name"
                />
                <div className="mt-2 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                    <FileText className="h-4 w-4" />
                    <span>Add Description</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                    <Upload className="h-4 w-4" />
                    <span>Add Thumbnail</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                    <Settings className="h-4 w-4" />
                    <span>Add Unit</span>
                  </div>
                  <Select defaultValue="Product">
                    <SelectTrigger className="w-32 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Product">Product</SelectItem>
                      <SelectItem value="Service">Service</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="col-span-1">
                <Input 
                  defaultValue="12"
                  className="text-center border-0 bg-transparent p-0"
                  data-testid="input-vat-rate"
                />
                <div className="text-center text-sm text-gray-500">%</div>
              </div>
              <div className="col-span-1">
                <Input 
                  defaultValue="1"
                  className="text-center border-0 bg-transparent p-0"
                  data-testid="input-quantity"
                />
              </div>
              <div className="col-span-1">
                <Input 
                  defaultValue="₱1"
                  className="text-center border-0 bg-transparent p-0"
                  data-testid="input-rate"
                />
              </div>
              <div className="col-span-2">
                <Input 
                  defaultValue="₱1.00"
                  className="text-center border-0 bg-transparent p-0"
                  data-testid="input-amount"
                />
              </div>
              <div className="col-span-1">
                <Input 
                  defaultValue="₱0.12"
                  className="text-center border-0 bg-transparent p-0"
                  data-testid="input-vat"
                />
              </div>
              <div className="col-span-2">
                <Input 
                  defaultValue="₱1.12"
                  className="text-center border-0 bg-transparent p-0 font-semibold"
                  data-testid="input-total"
                />
              </div>
              <div className="col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </Button>
              </div>
            </div>
            
            {/* Add New Line */}
            <div className="p-4 text-center">
              <Button
                type="button"
                variant="ghost"
                className="text-purple-600 hover:text-purple-800"
                onClick={() => setLineItems([...lineItems, {
                  description: "",
                  details: "",
                  quantity: "1",
                  unitPrice: "0",
                  total: "0",
                  unit: "ea",
                  sortOrder: lineItems.length
                }])}
                data-testid="button-add-line-item"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Line
              </Button>
            </div>
          </div>
        </div>

        {/* Totals Section */}
        <div className="mb-12">
          <div className="max-w-md ml-auto space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between text-base">
                <span>Amount</span>
                <span className="font-semibold" data-testid="text-subtotal">₱1.00</span>
              </div>
              <div className="flex justify-between text-base">
                <span>VAT</span>
                <span className="font-semibold" data-testid="text-tax-amount">₱0.12</span>
              </div>
              
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                  <Plus className="h-4 w-4" />
                  <span>Add Discounts/Additional Charges</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer">
                  <span>👁</span>
                  <span>Hide Totals</span>
                </div>
                <div className="flex items-center gap-2 space-x-4">
                  <label className="flex items-center gap-2 text-sm text-gray-500">
                    <input type="radio" name="rounding" />
                    <span>Round Up</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-500">
                    <input type="radio" name="rounding" />
                    <span>Round Down</span>
                  </label>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <input type="checkbox" />
                  <span>Summarise Total Quantity</span>
                </div>
              </div>
            </div>
            
            <div className="border-t-2 border-gray-200 pt-4">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-2xl font-bold">Total</span>
                  <span className="text-lg text-gray-500 ml-2">(PHP)</span>
                </div>
                <span className="text-2xl font-bold" data-testid="text-total">₱1.12</span>
              </div>
            </div>
          </div>
        </div>

        {/* Signature */}
        <div className="mb-8">
          <div className="max-w-md ml-auto border border-dashed border-purple-300 rounded-lg p-6 text-center">
            <div className="flex items-center justify-center gap-2 text-purple-600 hover:text-purple-800 cursor-pointer">
              <Edit2 className="h-4 w-4" />
              <span>Add Signature</span>
            </div>
          </div>
        </div>

        {/* Action Sections */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className="border border-purple-200 rounded-lg p-6 text-center hover:bg-purple-50 transition-colors cursor-pointer">
            <FileText className="h-8 w-8 text-purple-600 mx-auto mb-3" />
            <div className="text-purple-600 font-medium">Add Terms & Conditions</div>
          </div>
          
          <div className="border border-purple-200 rounded-lg p-6 text-center hover:bg-purple-50 transition-colors cursor-pointer">
            <FileText className="h-8 w-8 text-purple-600 mx-auto mb-3" />
            <div className="text-purple-600 font-medium">Add Notes</div>
          </div>
          
          <div className="border border-purple-200 rounded-lg p-6 text-center hover:bg-purple-50 transition-colors cursor-pointer">
            <Paperclip className="h-8 w-8 text-purple-600 mx-auto mb-3" />
            <div className="text-purple-600 font-medium">Add Attachments</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mb-8">
          <div className="border border-purple-200 rounded-lg p-6 text-center hover:bg-purple-50 transition-colors cursor-pointer">
            <FileText className="h-8 w-8 text-purple-600 mx-auto mb-3" />
            <div className="text-purple-600 font-medium">Add Additional Info</div>
          </div>
          
          <div className="border border-purple-200 rounded-lg p-6 text-center hover:bg-purple-50 transition-colors cursor-pointer">
            <Mail className="h-8 w-8 text-purple-600 mx-auto mb-3" />
            <div className="text-purple-600 font-medium">Add Contact Details</div>
          </div>
        </div>

        {/* Hidden Form Fields for Compatibility */}
        <div className="hidden">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="terms"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="taxRate"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input {...field} />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        {/* Action Button */}
        <div className="text-center">
          <Button
            type="button"
            onClick={form.handleSubmit(handleSave)}
            disabled={isLoading}
            className="bg-pink-600 hover:bg-pink-700 text-white px-8 py-3 text-lg rounded-lg"
            data-testid="button-save-quote"
          >
            {isLoading ? "Saving..." : "Save & Continue"}
          </Button>
        </div>
      </Form>
    </div>
  );
}
