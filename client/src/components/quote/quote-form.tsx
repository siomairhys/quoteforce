
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Upload, FileText, Mail, Calculator, Building2, Trash2, Paperclip, Eye, Check, X, Settings } from "lucide-react";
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
    <div className="min-h-screen bg-slate-50">
      <Form {...form}>
        <div className="max-w-5xl mx-auto p-8">
          {/* Professional Quote Document */}
          <div className="bg-white shadow-2xl border border-slate-200 rounded-none">
            
            {/* Document Header */}
            <div className="border-b-4 border-slate-900 bg-white p-8">
              <div className="flex justify-between items-start">
                {/* Company Info */}
                <div className="flex-1">
                  <div className="mb-6">
                    <h1 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-1">
                      From
                    </h1>
                    <div className="text-lg font-bold text-slate-900 mb-2">
                      {company?.name || "Your Company Inc."}
                    </div>
                    <div className="text-sm text-slate-600 leading-relaxed">
                      {company?.address ? (
                        company.address.split('\n').map((line, i) => (
                          <div key={i}>{line}</div>
                        ))
                      ) : (
                        <>
                          <div>1234 Business Street</div>
                          <div>Business City, ST 12345</div>
                          <div>Phone: (555) 123-4567</div>
                          <div>Email: info@company.com</div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quote Title & Number */}
                <div className="text-right">
                  <h1 className="text-5xl font-bold text-slate-900 mb-4">QUOTE</h1>
                  <div className="space-y-2">
                    <div className="flex items-center justify-end gap-4">
                      <span className="text-sm font-medium text-slate-600 w-20 text-right">Quote #</span>
                      <FormField
                        control={form.control}
                        name="number"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input 
                                placeholder="QT-2024-001" 
                                {...field} 
                                className="w-40 text-right border-0 border-b-2 border-slate-300 rounded-none bg-transparent font-medium focus:border-slate-600"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex items-center justify-end gap-4">
                      <span className="text-sm font-medium text-slate-600 w-20 text-right">Date</span>
                      <span className="w-40 text-right text-sm font-medium">
                        {new Date().toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-4">
                      <span className="text-sm font-medium text-slate-600 w-20 text-right">Valid Until</span>
                      <FormField
                        control={form.control}
                        name="validUntil"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input 
                                type="date" 
                                {...field} 
                                className="w-40 text-right border-0 border-b-2 border-slate-300 rounded-none bg-transparent font-medium focus:border-slate-600"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bill To & Project Information */}
            <div className="p-8 border-b border-slate-200">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                
                {/* Bill To Section */}
                <div>
                  <h2 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4">
                    Bill To
                  </h2>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="clientId"
                      render={({ field }) => (
                        <FormItem>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600">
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

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="clientName"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input 
                                placeholder="Client Name *" 
                                {...field} 
                                className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600 font-medium"
                              />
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
                            <FormControl>
                              <Input 
                                placeholder="Company" 
                                {...field} 
                                className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="clientEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input 
                                type="email" 
                                placeholder="Email" 
                                {...field} 
                                className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="clientPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input 
                                placeholder="Phone" 
                                {...field} 
                                className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600"
                              />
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
                          <FormControl>
                            <Textarea 
                              placeholder="Address" 
                              {...field} 
                              rows={3}
                              className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600 resize-none"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Project Details */}
                <div>
                  <h2 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4">
                    Project Details
                  </h2>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input 
                              placeholder="Project Title *" 
                              {...field} 
                              className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600 font-medium text-lg"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="serviceType"
                        render={({ field }) => (
                          <FormItem>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600">
                                  <SelectValue placeholder="Service Type" />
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
                            <FormControl>
                              <Input 
                                type="date" 
                                {...field} 
                                className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600"
                              />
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
                          <FormControl>
                            <Textarea 
                              placeholder="Project description and specifications..."
                              {...field}
                              rows={6}
                              className="border-0 border-b-2 border-slate-300 rounded-none bg-transparent focus:border-slate-600 resize-none"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Pricing Settings Panel */}
            <div className="border-b border-slate-200">
              <button
                type="button"
                onClick={() => setShowPricingSettings(!showPricingSettings)}
                className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Settings className="h-5 w-5 text-slate-600" />
                  <span className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                    Pricing Settings
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {showPricingSettings ? "Hide" : "Show"} configuration
                </div>
              </button>

              {showPricingSettings && (
                <div className="px-6 pb-6">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <FormField
                      control={form.control}
                      name="laborRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-600">Labor Rate ($/hr)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              className="border border-slate-300 rounded focus:border-slate-600"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="materialMarkup"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-600">Material Markup (%)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              className="border border-slate-300 rounded focus:border-slate-600"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="taxRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-600">Tax Rate (%)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="border border-slate-300 rounded focus:border-slate-600">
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
                          <FormLabel className="text-xs text-slate-600">Shipping ($)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              className="border border-slate-300 rounded focus:border-slate-600"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="discountPercent"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-600">Discount (%)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field} 
                              className="border border-slate-300 rounded focus:border-slate-600"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Quick Add Templates */}
                  {form.watch("serviceType") && predefinedItems[form.watch("serviceType") as keyof typeof predefinedItems] && (
                    <div className="mt-6">
                      <Label className="text-xs text-slate-600 mb-3 block">Quick Add Common Items</Label>
                      <div className="flex flex-wrap gap-2">
                        {predefinedItems[form.watch("serviceType") as keyof typeof predefinedItems].map((item, index) => (
                          <Button
                            key={index}
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => addPredefinedItem(item)}
                            className="text-xs border-slate-300 hover:border-slate-600"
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
            <div className="p-8 border-b border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                  Items & Services
                </h2>
                <Button 
                  type="button" 
                  onClick={addCustomItem} 
                  variant="outline"
                  size="sm"
                  className="border-slate-300 hover:border-slate-600"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>

              {lineItems.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-slate-300 bg-slate-50">
                  <Calculator className="h-12 w-12 mx-auto mb-4 text-slate-400" />
                  <h3 className="text-lg font-medium text-slate-700 mb-2">No items added yet</h3>
                  <p className="text-slate-500 mb-6">Add line items to build your quote</p>
                  <Button type="button" onClick={addCustomItem} className="bg-slate-900 hover:bg-slate-800">
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Item
                  </Button>
                </div>
              ) : (
                <div className="border border-slate-300">
                  {/* Table Header */}
                  <div className="bg-slate-900 text-white grid grid-cols-12 gap-4 p-4 text-sm font-medium">
                    <div className="col-span-5">Description</div>
                    <div className="col-span-2 text-center">Qty</div>
                    <div className="col-span-2 text-center">Unit Price</div>
                    <div className="col-span-2 text-center">Amount</div>
                    <div className="col-span-1 text-center">Actions</div>
                  </div>

                  {/* Table Rows */}
                  {lineItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-4 p-4 border-b border-slate-200 hover:bg-slate-50">
                      <div className="col-span-5 space-y-2">
                        <Input
                          placeholder="Item description"
                          value={item.description}
                          onChange={(e) => updateLineItem(index, "description", e.target.value)}
                          className="font-medium border-slate-300 focus:border-slate-600"
                        />
                        <Textarea
                          placeholder="Additional details..."
                          value={item.details}
                          onChange={(e) => updateLineItem(index, "details", e.target.value)}
                          rows={2}
                          className="text-sm resize-none border-slate-300 focus:border-slate-600"
                        />
                      </div>

                      <div className="col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="1"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(index, "quantity", e.target.value)}
                          className="text-center border-slate-300 focus:border-slate-600"
                        />
                      </div>

                      <div className="col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={item.unitPrice}
                          onChange={(e) => updateLineItem(index, "unitPrice", e.target.value)}
                          className="text-center border-slate-300 focus:border-slate-600"
                        />
                      </div>

                      <div className="col-span-2">
                        <div className="text-lg font-bold text-center py-2 text-slate-900">
                          ${parseFloat(item.total || "0").toFixed(2)}
                        </div>
                      </div>

                      <div className="col-span-1 text-center">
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
              <div className="p-8 border-b border-slate-200">
                <div className="flex justify-end">
                  <div className="w-80">
                    <div className="space-y-3">
                      <div className="flex justify-between text-slate-700">
                        <span>Subtotal:</span>
                        <span className="font-medium">${subtotal.toFixed(2)}</span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span>Discount ({(discountPercent * 100).toFixed(1)}%):</span>
                          <span className="font-medium">-${discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {taxAmount > 0 && (
                        <div className="flex justify-between text-slate-700">
                          <span>Tax ({(taxRate * 100).toFixed(1)}%):</span>
                          <span className="font-medium">${taxAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {shippingCost > 0 && (
                        <div className="flex justify-between text-slate-700">
                          <span>Shipping:</span>
                          <span className="font-medium">${shippingCost.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t-2 border-slate-900 pt-3">
                        <div className="flex justify-between text-xl font-bold text-slate-900">
                          <span>Total:</span>
                          <span>${total.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Terms and Notes */}
            <div className="p-8 border-b border-slate-200">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4">
                    Terms & Conditions
                  </h3>
                  <FormField
                    control={form.control}
                    name="terms"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea 
                            placeholder="Payment terms, delivery conditions, warranty information..."
                            rows={8}
                            {...field}
                            className="border border-slate-300 rounded focus:border-slate-600 resize-none"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4">
                    Internal Notes
                  </h3>
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Textarea 
                            placeholder="Private notes (not visible to client)"
                            rows={8}
                            {...field}
                            className="border-2 border-dashed border-slate-300 rounded focus:border-slate-600 resize-none bg-slate-50"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-8 bg-slate-50">
              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  onClick={form.handleSubmit(handleSave)}
                  disabled={isLoading}
                  variant="outline"
                  size="lg"
                  className="border-slate-300 hover:border-slate-600 text-slate-700"
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-400 border-t-transparent mr-2" />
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
                  className="bg-slate-900 hover:bg-slate-800 text-white"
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
