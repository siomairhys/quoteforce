import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Upload, FileText, Mail, Calculator, Building2, Trash2, Paperclip, Eye, Check, X, Settings, ArrowLeft, Save, Send } from "lucide-react";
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
  description: z.string().optional().or(z.literal("")),
  clientId: z.string().optional().or(z.literal("")),
  // Client details for inline creation
  clientName: z.string().optional().or(z.literal("")),
  clientEmail: z.string().optional().or(z.literal("")),
  clientPhone: z.string().optional().or(z.literal("")),
  clientCompany: z.string().optional().or(z.literal("")),
  clientAddress: z.string().optional().or(z.literal("")),
  // Company details (FROM section)
  companyName: z.string().optional().or(z.literal("")),
  companyEmail: z.string().optional().or(z.literal("")),
  companyPhone: z.string().optional().or(z.literal("")),
  companyAddress: z.string().optional().or(z.literal("")),
  // Project details
  serviceType: z.string().optional().or(z.literal("")),
  customServiceType: z.string().optional().or(z.literal("")),
  projectLocation: z.string().optional().or(z.literal("")),
  deadline: z.string().optional().or(z.literal("")),
  specifications: z.string().optional().or(z.literal("")),
  validUntil: z.string().optional().or(z.literal("")),
  terms: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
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
  urlPrefilledData?: {
    billTo?: string;
    projectTitle?: string;
    serviceType?: string;
    clientEmail?: string;
    clientPhone?: string;
    clientAddress?: string;
    clientCompany?: string;
  };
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

export interface QuoteFormRef {
  getCurrentFormData: () => QuoteWithDetails;
}

const QuoteForm = forwardRef<QuoteFormRef, QuoteFormProps>(({ quote, urlPrefilledData, onSave, onSend, isLoading, onPreviewData }, ref) => {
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
  const [showPricingSettings, setShowPricingSettings] = useState(true);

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
      title: quote?.title || urlPrefilledData?.projectTitle || "",
      description: quote?.description || "",
      clientId: quote?.clientId || "",
      clientName: quote?.client?.name || urlPrefilledData?.billTo || "",
      clientEmail: quote?.client?.email || urlPrefilledData?.clientEmail || "",
      clientPhone: quote?.client?.phone || urlPrefilledData?.clientPhone || "",
      clientCompany: urlPrefilledData?.clientCompany || "",
      clientAddress: quote?.client?.address || urlPrefilledData?.clientAddress || "",
      companyName: quote?.companyName || "",
      companyEmail: quote?.companyEmail || "",
      companyPhone: quote?.companyPhone || "",
      companyAddress: quote?.companyAddress || "",
      serviceType: urlPrefilledData?.serviceType ? "Custom" : "",
      customServiceType: urlPrefilledData?.serviceType || "",
      projectLocation: "",
      deadline: "",
      specifications: "",
      validUntil: quote?.validUntil ? new Date(quote.validUntil).toISOString().split('T')[0] : "",
      terms: quote?.terms || "",
      notes: quote?.notes || "",
      laborRate: "50",
      materialMarkup: "15",
      taxRate: quote?.taxRate?.toString() || "0",
      shippingCost: quote?.shippingCost?.toString() || "0",
      discountPercent: quote?.discountPercent?.toString() || "0",
    },
  });

  // Auto-populate company info when component mounts if setting is enabled
  useEffect(() => {
    if (company && company.autoPopulateFromSection && !quote) {
      form.setValue('companyName', company.name || '');
      form.setValue('companyEmail', company.email || '');
      form.setValue('companyPhone', company.phone || '');
      const fullAddress = [
        company.address,
        company.city,
        company.state,
        company.postalCode,
        company.country
      ].filter(Boolean).join(', ');
      form.setValue('companyAddress', fullAddress || '');
    }
  }, [company, quote, form]);

  // Load URL prefilled data (from ProspectIQ)
  useEffect(() => {
    if (urlPrefilledData && !quote) {
      // Only apply URL parameters when creating a new quote (not editing)
      if (urlPrefilledData.billTo) {
        form.setValue('clientName', urlPrefilledData.billTo);
      }
      if (urlPrefilledData.projectTitle) {
        form.setValue('title', urlPrefilledData.projectTitle);
      }
      if (urlPrefilledData.serviceType) {
        // Set service type to "Custom" and custom value to the URL param
        form.setValue('serviceType', 'Custom');
        form.setValue('customServiceType', urlPrefilledData.serviceType);
      }
      if (urlPrefilledData.clientEmail) {
        form.setValue('clientEmail', urlPrefilledData.clientEmail);
      }
      if (urlPrefilledData.clientPhone) {
        form.setValue('clientPhone', urlPrefilledData.clientPhone);
      }
      if (urlPrefilledData.clientAddress) {
        form.setValue('clientAddress', urlPrefilledData.clientAddress);
      }
      if (urlPrefilledData.clientCompany) {
        form.setValue('clientCompany', urlPrefilledData.clientCompany);
      }
    }
  }, [urlPrefilledData, quote, form]);

  // Load template data if available
  useEffect(() => {
    const templateData = localStorage.getItem('quoteTemplate');
    if (templateData) {
      try {
        const template = JSON.parse(templateData);

        // Set form values from template
        form.setValue('title', template.title || '');
        form.setValue('serviceType', template.serviceType || '');
        form.setValue('specifications', template.specifications || '');
        form.setValue('terms', template.terms || '');
        form.setValue('laborRate', template.laborRate || '50');
        form.setValue('materialMarkup', template.materialMarkup || '15');
        form.setValue('taxRate', template.taxRate || '0');

        // Set line items from template
        if (template.lineItems && template.lineItems.length > 0) {
          const templateLineItems = template.lineItems.map((item: any, index: number) => {
            const quantity = parseFloat(item.quantity || "0");
            const unitPrice = parseFloat(item.unitPrice || "0");
            const total = (quantity * unitPrice).toFixed(2);

            return {
              description: item.description || "",
              details: item.details || "",
              category: item.category || "Other",
              quantity: item.quantity || "1",
              unitPrice: item.unitPrice || "0",
              materialCost: "0",
              laborHours: "0",
              total: total,
              unit: item.unit || "ea",
              sortOrder: index
            };
          });
          setLineItems(templateLineItems);
        }

        // Clear template data after loading
        localStorage.removeItem('quoteTemplate');

        toast({ title: "Template loaded successfully" });
      } catch (error) {
        console.error('Error loading template:', error);
        localStorage.removeItem('quoteTemplate');
      }
    }
  }, [form, toast]);

  // Watch form values for real-time calculations
  const watchedValues = form.watch();
  const laborRate = parseFloat(watchedValues.laborRate || "0");
  const materialMarkup = parseFloat(watchedValues.materialMarkup || "0") / 100;
  const taxRate = parseFloat(watchedValues.taxRate || "0") / 100;
  const shippingCost = parseFloat(watchedValues.shippingCost || "0");
  const discountPercent = parseFloat(watchedValues.discountPercent || "0") / 100;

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

  // Calculate totals with proper validation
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
      laborHours: "0",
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
    const previewQuote: any = {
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
      taxRate: formData.taxRate || "0",
      status: "draft",
      createdAt: new Date(),
      updatedAt: new Date(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : null,
      terms: formData.terms || "",
      notes: formData.notes || "",
      clientId: formData.clientId || "",
      userId: "",
      // Add company data from form
      companyName: formData.companyName || "",
      companyEmail: formData.companyEmail || "",
      companyPhone: formData.companyPhone || "",
      companyAddress: formData.companyAddress || "",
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
    console.log("DEBUG handleSave - formData:", {
      clientId: formData.clientId,
      clientName: formData.clientName,
      allFormValues: form.getValues()
    });
    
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
      companyName: formData.companyName || "",
      companyEmail: formData.companyEmail || "",
      companyPhone: formData.companyPhone || "",
      companyAddress: formData.companyAddress || "",
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        company: formData.clientCompany || "",
      } : null,
    };
    console.log("DEBUG handleSave - quoteData being sent:", quoteData);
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
      companyName: formData.companyName || "",
      companyEmail: formData.companyEmail || "",
      companyPhone: formData.companyPhone || "",
      companyAddress: formData.companyAddress || "",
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
        <div className="max-w-5xl mx-auto p-6">
          {/* Document Container */}
          <div className="bg-white shadow-xl border border-gray-200 rounded-lg overflow-hidden">

            {/* Quote Header */}
            <div className="border-b-4 border-primary bg-white px-8 py-6">
              <div className="flex justify-between items-start">
                {/* Company Info - Editable */}
                <div className="flex-1">
                  <div className="mb-6">
                    <h1 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                      From
                    </h1>
                    <div className="space-y-2">
                      <FormField
                        control={form.control}
                        name="companyName"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="Your Company Inc."
                                {...field}
                                className="text-lg font-bold border-0 border-b-2 border-gray-300 rounded-none bg-transparent focus:border-primary px-0 max-w-xs"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="companyAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="1234 Business Street, City, ST 12345"
                                {...field}
                                className="text-sm border-0 border-b border-gray-300 rounded-none bg-transparent focus:border-primary px-0 max-w-md"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="companyPhone"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="Phone: (555) 123-4567"
                                {...field}
                                className="text-sm border-0 border-b border-gray-300 rounded-none bg-transparent focus:border-primary px-0 max-w-xs"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="companyEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="Email: info@company.com"
                                {...field}
                                className="text-sm border-0 border-b border-gray-300 rounded-none bg-transparent focus:border-primary px-0 max-w-xs"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Quote Title & Number */}
                <div className="text-right">
                  <h1 className="text-4xl font-bold text-primary mb-4">QUOTE</h1>
                  <div className="space-y-3">
                    <div className="flex items-center justify-end gap-4">
                      <span className="text-sm font-medium text-gray-600 w-20 text-right">Quote #</span>
                      <span className="w-40 text-right text-sm font-semibold">
                        {form.watch("number") || "QT-2024-001"}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-4">
                      <span className="text-sm font-medium text-gray-600 w-20 text-right">Date</span>
                      <span className="w-40 text-right text-sm font-medium">
                        {new Date().toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-4">
                      <span className="text-sm font-medium text-gray-600 w-20 text-right">Valid Until</span>
                      <FormField
                        control={form.control}
                        name="validUntil"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                className="w-40 text-right border-0 border-b-2 border-gray-300 rounded-none bg-transparent font-medium focus:border-primary text-sm"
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
            <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Bill To Section */}
                <div>
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-4 flex items-center">
                    <Building2 className="h-4 w-4 mr-2" />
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
                              <SelectTrigger className="border-gray-300 focus:border-primary">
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
                                className="border-gray-300 focus:border-primary font-medium"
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
                                className="border-gray-300 focus:border-primary"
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
                                className="border-gray-300 focus:border-primary"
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
                                className="border-gray-300 focus:border-primary"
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
                              className="border-gray-300 focus:border-primary resize-none"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Project Details */}
                <div>
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-4 flex items-center">
                    <FileText className="h-4 w-4 mr-2" />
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
                              className="border-gray-300 focus:border-primary font-semibold text-lg"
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
                                <SelectTrigger className="border-gray-300 focus:border-primary" data-testid="select-service-type">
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
                                className="border-gray-300 focus:border-primary"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Custom Service Type Field - Shows when "Custom" is selected */}
                    {form.watch("serviceType") === "Custom" && (
                      <FormField
                        control={form.control}
                        name="customServiceType"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                placeholder="Enter custom service type..."
                                {...field}
                                className="border-gray-300 focus:border-primary"
                                data-testid="input-custom-service-type"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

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
                              className="border-gray-300 focus:border-primary resize-none"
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
            <div className="border-b border-gray-200 bg-muted">
              <div className="flex items-center gap-3 px-6 py-4">
                <Settings className="h-5 w-5 text-primary" />
                <span className="text-sm font-bold text-primary uppercase tracking-wider">
                  Pricing Configuration
                </span>
              </div>

              <div className="px-6 pb-6 bg-white border-t border-primary/20">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <FormField
                    control={form.control}
                    name="laborRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-gray-600 font-medium">Labor Rate ($/hr)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            {...field}
                            className="border-gray-300 focus:border-primary"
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
                        <FormLabel className="text-xs text-gray-600 font-medium">Material Markup (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            {...field}
                            className="border-gray-300 focus:border-primary"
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
                        <FormLabel className="text-xs text-gray-600 font-medium">Tax Rate (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="shippingCost"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-gray-600 font-medium">Shipping ($)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            {...field}
                            className="border-gray-300 focus:border-primary"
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
                        <FormLabel className="text-xs text-gray-600 font-medium">Discount (%)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                {/* Quick Add Templates */}
                {form.watch("serviceType") && predefinedItems[form.watch("serviceType") as keyof typeof predefinedItems] && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <Label className="text-xs text-gray-600 mb-3 block font-medium">Quick Add Common Items</Label>
                    <div className="flex flex-wrap gap-2">
                      {predefinedItems[form.watch("serviceType") as keyof typeof predefinedItems].map((item, index) => (
                        <Button
                          key={index}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => addPredefinedItem(item)}
                          className="text-xs border-gray-300 hover:border-primary hover:bg-muted"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          {item.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Line Items Section */}
            <div className="px-8 py-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider flex items-center">
                  <Calculator className="h-4 w-4 mr-2" />
                  Items & Services
                </h2>
                <Button
                  type="button"
                  onClick={addCustomItem}
                  variant="outline"
                  size="sm"
                  className="border-gray-300 hover:border-primary hover:bg-muted"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>

              {lineItems.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-gray-300 bg-gray-50 rounded-lg">
                  <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-medium text-gray-700 mb-2">No items added yet</h3>
                  <p className="text-gray-500 mb-6">Add line items to build your quote</p>
                  <Button type="button" onClick={addCustomItem} className="bg-primary hover:bg-primary/90">
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Item
                  </Button>
                </div>
              ) : (
                <div className="border border-gray-300 rounded-lg overflow-hidden">
                  {/* Table Header */}
                  <div className="bg-primary text-white grid grid-cols-12 gap-4 p-4 text-sm font-medium">
                    <div className="col-span-5">Description</div>
                    <div className="col-span-2 text-center">Qty</div>
                    <div className="col-span-2 text-center">Unit Price</div>
                    <div className="col-span-2 text-center">Amount</div>
                    <div className="col-span-1 text-center">Actions</div>
                  </div>

                  {/* Table Rows */}
                  {lineItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-4 p-4 border-b border-gray-200 hover:bg-gray-50 transition-colors">
                      <div className="col-span-5 space-y-2">
                        <Input
                          placeholder="Item description"
                          value={item.description}
                          onChange={(e) => updateLineItem(index, "description", e.target.value)}
                          className="font-medium border-gray-300 focus:border-primary"
                        />
                        <Textarea
                          placeholder="Additional details..."
                          value={item.details}
                          onChange={(e) => updateLineItem(index, "details", e.target.value)}
                          rows={2}
                          className="text-sm resize-none border-gray-300 focus:border-primary"
                        />
                      </div>

                      <div className="col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="1"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(index, "quantity", e.target.value)}
                          className="text-center border-gray-300 focus:border-primary"
                        />
                      </div>

                      <div className="col-span-2">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={item.unitPrice}
                          onChange={(e) => updateLineItem(index, "unitPrice", e.target.value)}
                          className="text-center border-gray-300 focus:border-primary"
                        />
                      </div>

                      <div className="col-span-2">
                        <div className="text-lg font-bold text-center py-2 text-gray-900">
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
              <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
                <div className="flex justify-end">
                  <div className="w-80 bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                    <div className="space-y-4">
                      <div className="flex justify-between text-gray-700">
                        <span className="font-medium">Subtotal:</span>
                        <span className="font-semibold">${subtotal.toFixed(2)}</span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span className="font-medium">Discount ({(discountPercent * 100).toFixed(1)}%):</span>
                          <span className="font-semibold">-${discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {taxAmount > 0 && (
                        <div className="flex justify-between text-gray-700">
                          <span className="font-medium">Tax ({(taxRate * 100).toFixed(1)}%):</span>
                          <span className="font-semibold">${taxAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {shippingCost > 0 && (
                        <div className="flex justify-between text-gray-700">
                          <span className="font-medium">Shipping:</span>
                          <span className="font-semibold">${shippingCost.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t-2 border-primary pt-4">
                        <div className="flex justify-between text-xl font-bold text-primary">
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
            <div className="px-8 py-6 border-b border-gray-200">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <h3 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-4">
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
                            className="border-gray-300 focus:border-primary resize-none"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
                  <h3 className="text-sm font-bold text-yellow-700 uppercase tracking-wider mb-4">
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
                            className="border-yellow-300 focus:border-yellow-500 resize-none bg-yellow-50"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="px-8 py-6 bg-gray-50">
              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  onClick={() => {
                    console.log("=== SAVE BUTTON CLICKED ===");
                    console.log("Form values:", form.getValues());
                    console.log("clientId:", form.getValues("clientId"));
                    console.log("clientName:", form.getValues("clientName"));
                    console.log("Form errors:", form.formState.errors);
                    form.handleSubmit(
                      (data) => {
                        console.log("VALIDATION PASSED - calling handleSave with:", data);
                        handleSave(data);
                      },
                      (errors) => {
                        console.error("VALIDATION FAILED:", errors);
                      }
                    )();
                  }}
                  disabled={isLoading}
                  variant="outline"
                  size="lg"
                  className="border-gray-300 hover:border-gray-600 text-gray-700"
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
                  onClick={() => {
                    console.log("=== SEND BUTTON CLICKED ===");
                    console.log("Form values:", form.getValues());
                    console.log("clientId:", form.getValues("clientId"));
                    console.log("clientName:", form.getValues("clientName"));
                    console.log("Form errors:", form.formState.errors);
                    form.handleSubmit(
                      (data) => {
                        console.log("VALIDATION PASSED - calling handleSend with:", data);
                        handleSend(data);
                      },
                      (errors) => {
                        console.error("VALIDATION FAILED:", errors);
                      }
                    )();
                  }}
                  disabled={isLoading}
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-white"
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