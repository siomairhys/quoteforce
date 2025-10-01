import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Upload, FileText, Mail, Calculator, Building2, Trash2, Paperclip, Eye, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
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
  clientCompany: z.string().optional(),
  clientAddress: z.string().optional(),
  // Project details
  serviceType: z.string().optional(),
  projectLocation: z.string().optional(),
  deadline: z.string().optional(),
  specifications: z.string().optional(),
  validUntil: z.string().optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  // Pricing
  laborRate: z.string().default("50"),
  materialMarkup: z.string().default("15"),
  taxRate: z.string().default("0"),
  shippingCost: z.string().default("0"),
  discountPercent: z.string().default("0"),
});

type QuoteFormData = z.infer<typeof quoteFormSchema>;

interface LineItem {
  id?: string;
  description: string;
  details: string;
  category: string;
  quantity: string;
  unitPrice: string;
  materialCost: string;
  laborHours: string;
  total: string;
  unit: string;
  sortOrder: number;
}

interface QuoteFormProps {
  quote?: QuoteWithDetails;
  onSave: (quoteData: any, lineItems: any[]) => void;
  onSend: (quoteData: any, lineItems: any[]) => void;
  isLoading?: boolean;
  onPreviewData?: (data: QuoteWithDetails) => void;
}

const serviceTypes = [
  "Web Development", "Mobile App Development", "Construction", "Consulting",
  "Design Services", "Marketing", "Maintenance", "Installation", "Custom"
];

const itemCategories = [
  "Materials", "Labor", "Equipment", "Software", "Consulting", "Travel", "Other"
];

const predefinedItems = {
  "Web Development": [
    { name: "Frontend Development", category: "Labor", unit: "hours", rate: "75" },
    { name: "Backend Development", category: "Labor", unit: "hours", rate: "85" },
    { name: "Database Design", category: "Labor", unit: "hours", rate: "80" },
    { name: "UI/UX Design", category: "Labor", unit: "hours", rate: "70" },
  ],
  "Construction": [
    { name: "Concrete", category: "Materials", unit: "cubic yards", rate: "120" },
    { name: "Steel Rebar", category: "Materials", unit: "tons", rate: "800" },
    { name: "General Labor", category: "Labor", unit: "hours", rate: "25" },
    { name: "Skilled Labor", category: "Labor", unit: "hours", rate: "45" },
  ]
};

import { forwardRef, useImperativeHandle } from "react";

export interface QuoteFormRef {
  getCurrentFormData: () => QuoteWithDetails;
}

const QuoteForm = forwardRef<QuoteFormRef, QuoteFormProps>(({ quote, onSave, onSend, isLoading, onPreviewData }, ref) => {
  const [lineItems, setLineItems] = useState<LineItem[]>(quote?.lineItems?.map(item => ({
    ...item,
    details: item.details || "",
    category: "Other",
    materialCost: "0",
    laborHours: "0",
    unit: item.unit || "ea",
    sortOrder: item.sortOrder || 0
  })) || []);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [showPricingSettings, setShowPricingSettings] = useState(false);

  const { data: clientsData } = useQuery({
    queryKey: ["/api/clients"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const clients = (clientsData as any)?.clients || [];
  const company = (companyData as any)?.company;
  const { toast } = useToast();

  const form = useForm<QuoteFormData>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      number: quote?.number || "",
      title: quote?.title || "",
      description: quote?.description || "",
      clientId: quote?.clientId || "",
      clientName: quote?.client?.name || "",
      clientEmail: quote?.client?.email || "",
      clientPhone: quote?.client?.phone || "",
      clientCompany: "",
      clientAddress: quote?.client?.address || "",
      serviceType: "",
      projectLocation: "",
      deadline: "",
      specifications: "",
      validUntil: quote?.validUntil ? new Date(quote.validUntil).toISOString().split('T')[0] : "",
      terms: quote?.terms || "",
      notes: quote?.notes || "",
      laborRate: "50",
      materialMarkup: "15",
      taxRate: quote?.taxRate || "0",
      shippingCost: quote?.shippingCost || "0",
      discountPercent: quote?.discountPercent || "0",
    },
  });

  // Dynamic calculations
  const laborRate = parseFloat(form.watch("laborRate") || "0");
  const materialMarkup = parseFloat(form.watch("materialMarkup") || "0") / 100;
  const taxRate = parseFloat(form.watch("taxRate") || "0") / 100;
  const shippingCost = parseFloat(form.watch("shippingCost") || "0");
  const discountPercent = parseFloat(form.watch("discountPercent") || "0") / 100;

  const calculateItemTotal = (item: LineItem) => {
    const quantity = parseFloat(item.quantity || "0");
    const materialCost = parseFloat(item.materialCost || "0");
    const laborHours = parseFloat(item.laborHours || "0");
    const unitPrice = parseFloat(item.unitPrice || "0");

    // If unit price is set, use it directly
    if (unitPrice > 0) {
      return quantity * unitPrice;
    }

    // Otherwise calculate from materials and labor
    const materialTotal = materialCost * (1 + materialMarkup);
    const laborTotal = laborHours * laborRate;
    return quantity * (materialTotal + laborTotal);
  };

  const recalculateLineItems = () => {
    const updatedItems = lineItems.map(item => ({
      ...item,
      total: calculateItemTotal(item).toFixed(2)
    }));
    setLineItems(updatedItems);
  };

  // Recalculate when pricing settings change
  useEffect(() => {
    recalculateLineItems();
  }, [laborRate, materialMarkup, taxRate, discountPercent, shippingCost]);

  // Calculate totals with better handling
  const subtotal = lineItems.reduce((sum, item) => {
    const itemTotal = parseFloat(item.total || "0");
    return sum + (isNaN(itemTotal) ? 0 : itemTotal);
  }, 0);
  const discountAmount = subtotal * discountPercent;
  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = subtotalAfterDiscount * taxRate;
  const total = subtotalAfterDiscount + taxAmount + shippingCost;

  const addPredefinedItem = (itemTemplate: any) => {
    const newItem: LineItem = {
      description: itemTemplate.name,
      details: "",
      category: itemTemplate.category,
      quantity: "1",
      unitPrice: itemTemplate.rate,
      materialCost: "0",
      laborHours: itemTemplate.category === "Labor" ? "1" : "0",
      total: itemTemplate.rate,
      unit: itemTemplate.unit,
      sortOrder: lineItems.length
    };
    setLineItems([...lineItems, newItem]);
  };

  const addCustomItem = () => {
    const newItem: LineItem = {
      description: "",
      details: "",
      category: "Other",
      quantity: "1",
      unitPrice: "0",
      materialCost: "0",
      laborHours: "0",
      total: "0",
      unit: "ea",
      sortOrder: lineItems.length
    };
    setLineItems([...lineItems, newItem]);
  };

  const updateLineItem = (index: number, field: keyof LineItem, value: string) => {
    const updatedItems = [...lineItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };

    // Recalculate total for this item
    updatedItems[index].total = calculateItemTotal(updatedItems[index]).toFixed(2);

    setLineItems(updatedItems);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setAttachedFiles([...attachedFiles, ...files]);
    toast({ title: `${files.length} file(s) attached successfully` });
  };

  const removeFile = (index: number) => {
    setAttachedFiles(attachedFiles.filter((_, i) => i !== index));
  };

  // Function to generate preview data from current form state
  const generatePreviewData = () => {
    const formData = form.getValues();

    // Create a mock QuoteWithDetails object from current form data
    const previewQuote: QuoteWithDetails = {
      id: "preview",
      number: formData.number || "PREVIEW",
      title: formData.title || "",
      description: formData.specifications || "",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      total: total.toFixed(2),
      discountPercent: formData.discountPercent || "0",
      discountAmount: discountAmount.toFixed(2),
      shippingCost: formData.shippingCost || "0",
      status: "draft",
      createdAt: new Date(),
      updatedAt: new Date(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : null,
      terms: formData.terms || "",
      notes: formData.notes || "",
      taxRate: formData.taxRate || "0",
      clientId: formData.clientId || "",
      userId: "",
      client: {
        id: "preview-client",
        name: formData.clientName || "Preview Client",
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        createdAt: new Date(),
        updatedAt: new Date(),
        userId: "",
        city: null,
        state: null,
        postalCode: null,
        country: null
      },
      lineItems: lineItems.map((item, index) => ({
        id: `preview-${index}`,
        quoteId: "preview",
        description: item.description,
        details: item.details,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        total: item.total,
        unit: item.unit,
        sortOrder: item.sortOrder
      }))
    };

    return previewQuote;
  };

  // Expose form data through ref
  useImperativeHandle(ref, () => ({
    getCurrentFormData: generatePreviewData
  }));

  const handleSave = (formData: QuoteFormData) => {
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const quoteData = {
      ...formData,
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      total: total.toFixed(2),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        company: formData.clientCompany || "",
      } : null,
    };
    onSave(quoteData, lineItems);
  };

  const handleSend = (formData: QuoteFormData) => {
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const quoteData = {
      ...formData,
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      total: total.toFixed(2),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        company: formData.clientCompany || "",
      } : null,
    };
    onSend(quoteData, lineItems);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Form {...form}>
        <div className="max-w-5xl mx-auto px-6 py-8">
          {/* Quote Document Layout */}
          <div className="bg-white shadow-lg rounded-lg overflow-hidden">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-3xl font-bold mb-2">QUOTE</h1>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <FormField
                        control={form.control}
                        name="number"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-blue-100">Quote Number</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="QT-2024-001" 
                                {...field} 
                                className="bg-white/10 border-white/20 text-white placeholder:text-blue-100"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div>
                      <FormField
                        control={form.control}
                        name="validUntil"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-blue-100">Valid Until</FormLabel>
                            <FormControl>
                              <Input 
                                type="date" 
                                {...field} 
                                className="bg-white/10 border-white/20 text-white"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Company Logo Placeholder */}
                <div className="text-right">
                  <div className="w-32 h-16 bg-white/10 border-2 border-dashed border-white/30 rounded flex items-center justify-center">
                    <div className="text-xs text-blue-100 text-center">
                      <Upload className="h-4 w-4 mx-auto mb-1" />
                      Company Logo
                    </div>
                  </div>
                  <div className="mt-4 text-sm">
                    <div className="font-medium">{company?.name || "Your Company"}</div>
                    <div className="text-blue-100 text-xs">
                      {company?.address ? (
                        company.address.split('\n').slice(0, 2).map((line, i) => (
                          <div key={i}>{line}</div>
                        ))
                      ) : (
                        <>
                          <div>Your Address</div>
                          <div>City, State 12345</div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="p-8 space-y-8">
              {/* Project & Client Information */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Bill To Section */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-blue-600" />
                    Bill To
                  </h3>
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <FormField
                      control={form.control}
                      name="clientId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Existing Client</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select existing client..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {clients.map((client: Client) => (
                                <SelectItem key={client.id} value={client.id}>
                                  {client.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="clientName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact Name *</FormLabel>
                            <FormControl>
                              <Input placeholder="John Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="clientCompany"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Company</FormLabel>
                            <FormControl>
                              <Input placeholder="ABC Corporation" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="clientEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="john@example.com" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="clientPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="+1 (555) 123-4567" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="clientAddress"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Textarea placeholder="123 Main St, City, State 12345" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Project Details */}
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600" />
                    Project Details
                  </h3>
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project Title *</FormLabel>
                          <FormControl>
                            <Input placeholder="Website Development Project" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="serviceType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Service Type</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select service..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {serviceTypes.map(type => (
                                  <SelectItem key={type} value={type}>{type}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="deadline"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Deadline</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="specifications"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Project Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Detailed project specifications and requirements..."
                              rows={4}
                              {...field}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Pricing Settings - Collapsible */}
              <div className="border rounded-lg">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowPricingSettings(!showPricingSettings)}
                  className="w-full justify-between p-4 h-auto"
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Calculator className="h-5 w-5 text-blue-600" />
                    Pricing Settings
                  </span>
                  <span className="text-xs text-gray-500">
                    {showPricingSettings ? "Hide" : "Show"} advanced pricing options
                  </span>
                </Button>

                {showPricingSettings && (
                  <div className="border-t p-4 bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="laborRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Labor Rate ($/hour)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="materialMarkup"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Material Markup (%)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="taxRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tax Rate (%)</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="0">0%</SelectItem>
                                <SelectItem value="5">5%</SelectItem>
                                <SelectItem value="8.25">8.25%</SelectItem>
                                <SelectItem value="10">10%</SelectItem>
                                <SelectItem value="12">12%</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="shippingCost"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Shipping/Delivery ($)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="discountPercent"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Discount (%)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Quick Add Templates */}
                    {form.watch("serviceType") && predefinedItems[form.watch("serviceType") as keyof typeof predefinedItems] && (
                      <div className="mt-4">
                        <Label className="text-sm font-medium mb-2 block">Quick Add Common Items</Label>
                        <div className="flex flex-wrap gap-2">
                          {predefinedItems[form.watch("serviceType") as keyof typeof predefinedItems].map((item, index) => (
                            <Button
                              key={index}
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => addPredefinedItem(item)}
                              className="text-xs"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              {item.name}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Line Items Section */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Line Items</h3>
                  <Button type="button" onClick={addCustomItem} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>

                {lineItems.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg bg-gray-50">
                    <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No items added yet</h3>
                    <p className="text-gray-500 mb-4">Add line items to build your quote</p>
                    <Button type="button" onClick={addCustomItem}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Item
                    </Button>
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    {/* Table Header */}
                    <div className="bg-gray-50 grid grid-cols-12 gap-4 p-4 text-sm font-medium text-gray-700">
                      <div className="col-span-5">Description</div>
                      <div className="col-span-2">Qty/Unit</div>
                      <div className="col-span-2">Unit Price</div>
                      <div className="col-span-2">Total</div>
                      <div className="col-span-1">Actions</div>
                    </div>

                    {/* Table Rows */}
                    {lineItems.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-4 p-4 border-t border-gray-200 hover:bg-gray-50">
                        <div className="col-span-5 space-y-2">
                          <Input
                            placeholder="Item description"
                            value={item.description}
                            onChange={(e) => updateLineItem(index, "description", e.target.value)}
                            className="font-medium"
                          />
                          <Textarea
                            placeholder="Additional details..."
                            value={item.details}
                            onChange={(e) => updateLineItem(index, "details", e.target.value)}
                            rows={2}
                            className="text-sm resize-none"
                          />
                        </div>

                        <div className="col-span-2 space-y-2">
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Quantity"
                            value={item.quantity}
                            onChange={(e) => updateLineItem(index, "quantity", e.target.value)}
                          />
                          <Input
                            placeholder="Unit (ea, hrs)"
                            value={item.unit}
                            onChange={(e) => updateLineItem(index, "unit", e.target.value)}
                            className="text-sm"
                          />
                        </div>

                        <div className="col-span-2">
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            value={item.unitPrice}
                            onChange={(e) => updateLineItem(index, "unitPrice", e.target.value)}
                          />
                        </div>

                        <div className="col-span-2">
                          <div className="text-lg font-semibold py-2">
                            ${parseFloat(item.total || "0").toFixed(2)}
                          </div>
                        </div>

                        <div className="col-span-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeLineItem(index)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals Section */}
              {lineItems.length > 0 && (
                <div className="flex justify-end">
                  <div className="w-80 bg-gray-50 rounded-lg p-6">
                    <h3 className="font-semibold mb-4">Quote Summary</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>${subtotal.toFixed(2)}</span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span>Discount ({(discountPercent * 100).toFixed(1)}%):</span>
                          <span>-${discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {taxAmount > 0 && (
                        <div className="flex justify-between">
                          <span>Tax ({(taxRate * 100).toFixed(1)}%):</span>
                          <span>${taxAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {shippingCost > 0 && (
                        <div className="flex justify-between">
                          <span>Shipping:</span>
                          <span>${shippingCost.toFixed(2)}</span>
                        </div>
                      )}
                      <Separator className="my-2" />
                      <div className="flex justify-between font-bold text-lg">
                        <span>Total:</span>
                        <span>${total.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Terms and Notes */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="terms"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Terms & Conditions</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Payment terms, delivery conditions, warranty information..."
                          rows={6}
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Internal Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Private notes (not visible to client)"
                          rows={6}
                          className="border-dashed"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-4 pt-6 border-t">
                <Button
                  type="button"
                  onClick={form.handleSubmit(handleSave)}
                  disabled={isLoading}
                  variant="outline"
                  size="lg"
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent mr-2" />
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
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Send to Client
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Form>
    </div>
  );
});

QuoteForm.displayName = "QuoteForm";

export default QuoteForm;