import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Edit2, Upload, Settings, FileText, Mail, Paperclip, Plus as AddIcon } from "lucide-react";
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
    <div className="max-w-5xl mx-auto p-8 bg-white min-h-screen">
      <Form {...form}>
        {/* Header Section */}
        <div className="flex justify-between items-start mb-12">
          <div className="space-y-6">
            {/* Invoice Title */}
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-bold text-gray-900">Invoice</h1>
              <Edit2 className="h-5 w-5 text-gray-400 cursor-pointer hover:text-gray-600" />
            </div>
            
            {/* Invoice Details */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <Label className="text-sm text-gray-600 font-medium">Invoice No*</Label>
                  <div className="flex items-center gap-2 border-b-2 border-gray-200 pb-1 min-h-[40px]">
                    <Input 
                      value={quote?.number || "A00001"} 
                      disabled 
                      className="border-0 rounded-none px-0 py-1 bg-transparent text-lg font-medium h-auto flex-1"
                      data-testid="input-invoice-number"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600 font-medium">Invoice Date*</Label>
                  <div className="flex items-center gap-2 border-b-2 border-gray-200 pb-1 min-h-[40px]">
                    <Input 
                      type="date" 
                      defaultValue={new Date().toISOString().split('T')[0]}
                      className="border-0 rounded-none px-0 py-1 bg-transparent text-lg h-auto flex-1"
                      data-testid="input-invoice-date"
                    />
                    <Calendar className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              </div>
              
              {/* Additional Options */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                  <Plus className="h-4 w-4" />
                  <span>Add due date</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800 cursor-pointer">
                  <Plus className="h-4 w-4" />
                  <span>Add More Fields</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Business Logo Area */}
          <div className="w-80 h-48 border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer relative overflow-hidden"
               onClick={() => document.getElementById('logo-upload')?.click()}
               data-testid="logo-upload-area">
            <input
              id="logo-upload"
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
              data-testid="input-logo-upload"
            />
            {company?.logo ? (
              <img 
                src={company.logo} 
                alt="Business Logo" 
                className="w-full h-full object-contain"
                data-testid="img-business-logo"
              />
            ) : isUploadingLogo ? (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-3"></div>
                <p className="text-sm text-gray-500">Uploading...</p>
              </div>
            ) : (
              <>
                <Upload className="h-12 w-12 text-gray-300 mb-3" />
                <div className="text-center">
                  <p className="text-lg font-medium text-gray-500 mb-1">Add Business Logo</p>
                  <p className="text-sm text-gray-400">Resolution up to 1080x1080px.</p>
                  <p className="text-sm text-gray-400">PNG or JPEG file.</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Billed By & Billed To Information */}
        <div className="grid grid-cols-2 gap-8 mb-12 p-6 border border-gray-200 rounded-lg bg-gray-50">
          {/* Billed By */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-300 pb-2">Billed By</h3>
            <p className="text-sm text-gray-500 mb-6">Your Details</p>
            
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
