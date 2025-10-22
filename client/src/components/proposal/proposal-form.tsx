import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Plus, Calendar, Calculator, Building2, Trash2, FileText, Mail, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QuoteWithDetails, Client } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

const proposalFormSchema = z.object({
  number: z.string().optional().or(z.literal("")),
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
  companyLogo: z.string().optional().or(z.literal("")),
  // Proposal-specific fields
  proposalTitle: z.string().optional().or(z.literal("")),
  projectTitle: z.string().optional().or(z.literal("")),
  executiveSummary: z.string().optional().or(z.literal("")),
  scopeOverview: z.string().optional().or(z.literal("")),
  valueProposition: z.string().optional().or(z.literal("")),
  projectLogistics: z.string().optional().or(z.literal("")),
  projectTimeline: z.string().optional().or(z.literal("")),
  warrantyInfo: z.string().optional().or(z.literal("")),
  // Standard fields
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

type ProposalFormData = z.infer<typeof proposalFormSchema>;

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

interface ProposalFormProps {
  proposal?: QuoteWithDetails;
  urlPrefilledData?: {
    billTo?: string;
    projectTitle?: string;
    serviceType?: string;
    clientEmail?: string;
    clientPhone?: string;
    clientAddress?: string;
    clientCompany?: string;
  };
  templateData?: any; // Proposal template data to pre-fill sections
  onSave: (proposalData: any, lineItems: any[]) => void;
  onSend: (proposalData: any, lineItems: any[]) => void;
  isLoading?: boolean;
  onPreviewData?: (data: QuoteWithDetails) => void;
}

export interface ProposalFormRef {
  getCurrentFormData: () => QuoteWithDetails;
  submitSave: () => void;
  submitSend: () => void;
}

const ProposalForm = forwardRef<ProposalFormRef, ProposalFormProps>(({ proposal, urlPrefilledData, templateData, onSave, onSend, isLoading, onPreviewData }, ref) => {
  const [lineItems, setLineItems] = useState<LineItem[]>(proposal?.lineItems?.map(item => ({
    ...item,
    details: item.details || "",
    category: "Other",
    materialCost: "0",
    laborHours: "0",
    unit: item.unit || "ea",
    sortOrder: item.sortOrder || 0
  })) || []);

  const { data: clientsData } = useQuery({
    queryKey: ["/api/clients"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const clients = (clientsData as any)?.clients || [];
  const company = (companyData as any)?.company;
  const user = (userData as any)?.user;
  const { toast } = useToast();

  const form = useForm<ProposalFormData>({
    resolver: zodResolver(proposalFormSchema),
    defaultValues: {
      number: proposal?.number || "",
      title: proposal?.title || urlPrefilledData?.projectTitle || "",
      description: proposal?.description || "",
      clientId: proposal?.clientId || "",
      clientName: proposal?.client?.name || urlPrefilledData?.billTo || "",
      clientEmail: proposal?.client?.email || urlPrefilledData?.clientEmail || "",
      clientPhone: proposal?.client?.phone || urlPrefilledData?.clientPhone || "",
      clientCompany: proposal?.client?.company || urlPrefilledData?.clientCompany || "",
      clientAddress: proposal?.client?.address || urlPrefilledData?.clientAddress || "",
      companyName: proposal?.companyName || "",
      companyEmail: proposal?.companyEmail || "",
      companyPhone: proposal?.companyPhone || "",
      companyAddress: proposal?.companyAddress || "",
      companyLogo: proposal?.companyLogo || "",
      proposalTitle: proposal?.proposalTitle || templateData?.defaultProposalTitle || "",
      projectTitle: proposal?.projectTitle || "",
      executiveSummary: proposal?.executiveSummary || templateData?.defaultExecutiveSummary || "",
      scopeOverview: proposal?.scopeOverview || templateData?.defaultScopeTemplate || "",
      valueProposition: proposal?.valueProposition || templateData?.defaultValueProposition || "",
      projectLogistics: proposal?.projectLogistics || templateData?.defaultLogistics || "",
      projectTimeline: proposal?.projectTimeline || templateData?.defaultTimeline || "",
      warrantyInfo: proposal?.warrantyInfo || templateData?.defaultWarranty || "",
      validUntil: proposal?.validUntil ? new Date(proposal.validUntil).toISOString().split('T')[0] : "",
      terms: proposal?.terms || templateData?.defaultTerms || "",
      notes: proposal?.notes || "",
      laborRate: "50",
      materialMarkup: "15",
      taxRate: proposal?.taxRate?.toString() || "0",
      shippingCost: proposal?.shippingCost?.toString() || "0",
      discountPercent: proposal?.discountPercent?.toString() || "0",
    },
  });

  // Auto-populate company info when component mounts if setting is enabled
  useEffect(() => {
    if (company && company.autoPopulateFromSection && !proposal) {
      form.setValue('companyName', company.name || '');
      form.setValue('companyEmail', company.email || '');
      form.setValue('companyPhone', company.phone || '');
      form.setValue('companyLogo', company.logo || '');
      const fullAddress = [
        company.address,
        company.city,
        company.state,
        company.postalCode,
        company.country
      ].filter(Boolean).join(', ');
      form.setValue('companyAddress', fullAddress || '');
    }
  }, [company, proposal, form]);

  // Apply template data when template is selected or clear when deselected
  useEffect(() => {
    if (!proposal) {
      if (templateData) {
        // Apply template data
        form.setValue('proposalTitle', templateData.defaultProposalTitle || '');
        form.setValue('executiveSummary', templateData.defaultExecutiveSummary || '');
        form.setValue('scopeOverview', templateData.defaultScopeTemplate || '');
        form.setValue('valueProposition', templateData.defaultValueProposition || '');
        form.setValue('projectLogistics', templateData.defaultLogistics || '');
        form.setValue('projectTimeline', templateData.defaultTimeline || '');
        form.setValue('warrantyInfo', templateData.defaultWarranty || '');
        form.setValue('terms', templateData.defaultTerms || '');
      } else {
        // Clear template fields when no template is selected (user chose "None")
        form.setValue('proposalTitle', '');
        form.setValue('executiveSummary', '');
        form.setValue('scopeOverview', '');
        form.setValue('valueProposition', '');
        form.setValue('projectLogistics', '');
        form.setValue('projectTimeline', '');
        form.setValue('warrantyInfo', '');
        form.setValue('terms', '');
      }
    }
  }, [templateData, proposal, form]);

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

    if (unitPrice > 0) {
      return quantity * unitPrice;
    }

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

  useEffect(() => {
    recalculateLineItems();
  }, [laborRate, materialMarkup, taxRate, discountPercent, shippingCost]);

  const subtotal = lineItems.reduce((sum, item) => {
    const itemTotal = parseFloat(item.total || "0");
    return sum + (isNaN(itemTotal) ? 0 : itemTotal);
  }, 0);

  const discountAmount = subtotal * discountPercent;
  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = subtotalAfterDiscount * taxRate;
  const total = subtotalAfterDiscount + taxAmount + shippingCost;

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
    updatedItems[index].total = calculateItemTotal(updatedItems[index]).toFixed(2);
    setLineItems(updatedItems);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const generatePreviewData = () => {
    const formData = form.getValues();

    const previewProposal: any = {
      id: "preview",
      number: formData.number || "PREVIEW",
      title: formData.title || "",
      description: formData.description || "",
      proposalTitle: formData.proposalTitle || "",
      projectTitle: formData.projectTitle || "",
      executiveSummary: formData.executiveSummary || "",
      scopeOverview: formData.scopeOverview || "",
      valueProposition: formData.valueProposition || "",
      projectLogistics: formData.projectLogistics || "",
      projectTimeline: formData.projectTimeline || "",
      warrantyInfo: formData.warrantyInfo || "",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      total: total.toFixed(2),
      discountPercent: formData.discountPercent || "0",
      discountAmount: discountAmount.toFixed(2),
      shippingCost: formData.shippingCost || "0",
      taxRate: formData.taxRate || "0",
      status: "proposal",
      createdAt: new Date(),
      updatedAt: new Date(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : null,
      terms: formData.terms || "",
      notes: formData.notes || "",
      clientId: formData.clientId || "",
      userId: "",
      companyName: formData.companyName || "",
      companyEmail: formData.companyEmail || "",
      companyPhone: formData.companyPhone || "",
      companyAddress: formData.companyAddress || "",
      companyLogo: formData.companyLogo || "",
      providerContact: user?.fullName || user?.username || "",
      client: {
        id: "preview-client",
        name: formData.clientName || "Preview Client",
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        company: formData.clientCompany || "",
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

    return previewProposal;
  };

  useImperativeHandle(ref, () => ({
    getCurrentFormData: generatePreviewData,
    submitSave: () => {
      form.handleSubmit(handleSave)();
    },
    submitSend: () => {
      form.handleSubmit(handleSend)();
    }
  }));

  const handleSave = (formData: ProposalFormData) => {
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const proposalData = {
      ...formData,
      status: "proposal",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      total: total.toFixed(2),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      companyName: formData.companyName || "",
      companyEmail: formData.companyEmail || "",
      companyPhone: formData.companyPhone || "",
      companyAddress: formData.companyAddress || "",
      companyLogo: formData.companyLogo || "",
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        company: formData.clientCompany || "",
      } : null,
    };
    onSave(proposalData, lineItems);
  };

  const handleSend = (formData: ProposalFormData) => {
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const proposalData = {
      ...formData,
      status: "proposal",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      total: total.toFixed(2),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      companyName: formData.companyName || "",
      companyEmail: formData.companyEmail || "",
      companyPhone: formData.companyPhone || "",
      companyAddress: formData.companyAddress || "",
      companyLogo: formData.companyLogo || "",
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        company: formData.clientCompany || "",
      } : null,
    };
    onSend(proposalData, lineItems);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Form {...form}>
        <div className="max-w-5xl mx-auto p-6">
          <div className="bg-white shadow-xl border border-gray-200 rounded-lg overflow-hidden">

            {/* Proposal Header */}
            <div className="border-b-4 border-primary bg-white px-8 py-6">
              <div className="flex justify-between items-start">
                {/* Company Info - Editable */}
                <div className="flex-1">
                  <div className="mb-6">
                    <h1 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                      From
                    </h1>
                    <div className="space-y-2">
                      {/* Company Logo Upload */}
                      <FormField
                        control={form.control}
                        name="companyLogo"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <div className="space-y-2">
                                {field.value && (
                                  <div className="relative inline-block">
                                    <img 
                                      src={field.value} 
                                      alt="Company Logo" 
                                      className="max-w-[200px] max-h-[80px] object-contain border border-gray-200 rounded"
                                    />
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 p-0"
                                      onClick={() => {
                                        form.setValue('companyLogo', '');
                                      }}
                                    >
                                      <span className="sr-only">Remove logo</span>
                                      ✕
                                    </Button>
                                  </div>
                                )}
                                {!field.value && (
                                  <label className="cursor-pointer">
                                    <div className="flex items-center gap-2 text-sm text-gray-600 hover:text-primary">
                                      <span>📤</span>
                                      <span>Upload Company Logo</span>
                                    </div>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                          const reader = new FileReader();
                                          reader.onloadend = () => {
                                            form.setValue('companyLogo', reader.result as string);
                                          };
                                          reader.readAsDataURL(file);
                                        }
                                      }}
                                    />
                                  </label>
                                )}
                              </div>
                            </FormControl>
                          </FormItem>
                        )}
                      />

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
                                data-testid="input-company-name"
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
                                data-testid="input-company-address"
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
                                data-testid="input-company-phone"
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
                                data-testid="input-company-email"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Proposal Title & Number */}
                <div className="text-right">
                  <h1 className="text-4xl font-bold text-primary mb-4">PROPOSAL</h1>
                  <div className="space-y-3">
                    <div className="text-sm">
                      <span className="text-gray-500 font-medium">Proposal #:</span>
                      <span className="ml-2 font-bold text-gray-700">{form.watch("number") || "Auto-generated"}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-500 font-medium">Date:</span>
                      <span className="ml-2 font-bold text-gray-700">{new Date().toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              {/* Client Information - Editable */}
              <div>
                <h1 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  To
                </h1>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-gray-600">Select Existing Client</FormLabel>
                        <Select
                          onValueChange={(value) => {
                            field.onChange(value);
                            const selectedClient = clients.find((c: Client) => c.id === value);
                            if (selectedClient) {
                              form.setValue('clientName', selectedClient.name);
                              form.setValue('clientEmail', selectedClient.email || '');
                              form.setValue('clientPhone', selectedClient.phone || '');
                              form.setValue('clientCompany', selectedClient.company || '');
                              form.setValue('clientAddress', selectedClient.address || '');
                            }
                          }}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger className="border-gray-300" data-testid="select-client">
                              <SelectValue placeholder="Choose existing client..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map((client: Client) => (
                              <SelectItem key={client.id} value={client.id}>
                                {client.name} {client.company ? `(${client.company})` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />

                  <div className="text-sm text-gray-500 flex items-center">
                    <span>Or fill in client details below</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <FormField
                    control={form.control}
                    name="clientName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-gray-600">Client Name *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="John Doe"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-client-name"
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
                        <FormLabel className="text-xs text-gray-600">Company</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Acme Inc."
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-client-company"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs text-gray-600">Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="john@example.com"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-client-email"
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
                        <FormLabel className="text-xs text-gray-600">Phone</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="(555) 123-4567"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-client-phone"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="clientAddress"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel className="text-xs text-gray-600">Address</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="123 Main St, City, ST 12345"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-client-address"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Basic Info */}
            <div className="px-8 py-6 border-b border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-gray-600">Proposal Title *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Website Development Proposal"
                          {...field}
                          className="border-gray-300 focus:border-primary"
                          data-testid="input-title"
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
                      <FormLabel className="text-xs text-gray-600">Valid Until</FormLabel>
                      <FormControl>
                        <Input
                          type="date"
                          {...field}
                          className="border-gray-300 focus:border-primary"
                          data-testid="input-valid-until"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Proposal Content Tabs */}
            <div className="px-8 py-6 border-b border-gray-200">
              <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-4">
                Proposal Content
              </h2>
              <Tabs defaultValue="executive" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="executive" data-testid="tab-executive">Executive Summary</TabsTrigger>
                  <TabsTrigger value="scope" data-testid="tab-scope">Scope & Value</TabsTrigger>
                  <TabsTrigger value="logistics" data-testid="tab-logistics">Logistics & Timeline</TabsTrigger>
                  <TabsTrigger value="warranty" data-testid="tab-warranty">Warranty & Terms</TabsTrigger>
                </TabsList>

                <TabsContent value="executive" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="proposalTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Proposal Header Title</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., COMMERCIAL ROOFING PARTNERSHIP PROPOSAL"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-proposal-title"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="projectTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Title</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Building Roof Restoration Project"
                            {...field}
                            className="border-gray-300 focus:border-primary"
                            data-testid="input-project-title"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="executiveSummary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Executive Summary</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Provide a high-level overview of the proposal, key objectives, and expected outcomes..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-executive-summary"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="scope" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="scopeOverview"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Scope Overview</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe the project scope, location, size, and key details..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-scope-overview"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="valueProposition"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Value Proposition</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Explain the strategic value, partnership benefits, and why your solution is the best choice..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-value-proposition"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="logistics" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="projectLogistics"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Logistics</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Detail the project logistics, requirements, coordination needs, and operational considerations..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-project-logistics"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="projectTimeline"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Timeline</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Outline the project timeline, key milestones, and completion schedule..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-project-timeline"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="warranty" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="warrantyInfo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Warranty Information</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe product warranties, workmanship guarantees, and coverage details..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-warranty-info"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="terms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Terms & Conditions</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Payment terms, delivery conditions, legal terms..."
                            rows={10}
                            {...field}
                            className="border-gray-300 focus:border-primary resize-none"
                            data-testid="textarea-terms"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>
              </Tabs>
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
                  data-testid="button-add-item"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>

              {lineItems.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-gray-300 bg-gray-50 rounded-lg">
                  <Calculator className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-medium text-gray-700 mb-2">No items added yet</h3>
                  <p className="text-gray-500 mb-6">Add line items to build your proposal</p>
                  <Button type="button" onClick={addCustomItem} className="bg-primary hover:bg-primary/90" data-testid="button-add-first-item">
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
                          data-testid={`input-item-description-${index}`}
                        />
                        <Textarea
                          placeholder="Additional details..."
                          value={item.details}
                          onChange={(e) => updateLineItem(index, "details", e.target.value)}
                          rows={2}
                          className="text-sm resize-none border-gray-300 focus:border-primary"
                          data-testid={`textarea-item-details-${index}`}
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
                          data-testid={`input-item-quantity-${index}`}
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
                          data-testid={`input-item-unit-price-${index}`}
                        />
                      </div>

                      <div className="col-span-2">
                        <div className="text-lg font-bold text-center py-2 text-gray-900" data-testid={`text-item-total-${index}`}>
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
                          data-testid={`button-remove-item-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Pricing Settings */}
            <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
              <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-4">
                Pricing Adjustments
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="taxRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-gray-600">Tax Rate (%)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          {...field}
                          className="border-gray-300 focus:border-primary"
                          data-testid="input-tax-rate"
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
                      <FormLabel className="text-xs text-gray-600">Discount (%)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          {...field}
                          className="border-gray-300 focus:border-primary"
                          data-testid="input-discount-percent"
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
                      <FormLabel className="text-xs text-gray-600">Shipping Cost ($)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          {...field}
                          className="border-gray-300 focus:border-primary"
                          data-testid="input-shipping-cost"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Totals Section */}
            {lineItems.length > 0 && (
              <div className="px-8 py-6 border-b border-gray-200 bg-gray-50">
                <div className="flex justify-end">
                  <div className="w-80 bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                    <div className="space-y-4">
                      <div className="flex justify-between text-gray-700">
                        <span className="font-medium">Subtotal:</span>
                        <span className="font-semibold" data-testid="text-subtotal">${subtotal.toFixed(2)}</span>
                      </div>
                      {discountAmount > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span className="font-medium">Discount ({(discountPercent * 100).toFixed(1)}%):</span>
                          <span className="font-semibold" data-testid="text-discount">-${discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {taxAmount > 0 && (
                        <div className="flex justify-between text-gray-700">
                          <span className="font-medium">Tax ({(taxRate * 100).toFixed(1)}%):</span>
                          <span className="font-semibold" data-testid="text-tax">${taxAmount.toFixed(2)}</span>
                        </div>
                      )}
                      {shippingCost > 0 && (
                        <div className="flex justify-between text-gray-700">
                          <span className="font-medium">Shipping:</span>
                          <span className="font-semibold" data-testid="text-shipping">${shippingCost.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t-2 border-primary pt-4">
                        <div className="flex justify-between text-xl font-bold text-primary">
                          <span>Total:</span>
                          <span data-testid="text-total">${total.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="px-8 py-6 border-b border-gray-200">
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
                          rows={6}
                          {...field}
                          className="border-yellow-300 focus:border-yellow-500 resize-none bg-yellow-50"
                          data-testid="textarea-notes"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="px-8 py-6 bg-gray-50">
              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  onClick={() => form.handleSubmit(handleSave)()}
                  disabled={isLoading}
                  variant="outline"
                  size="lg"
                  className="border-gray-300 hover:border-gray-600 text-gray-700"
                  data-testid="button-save"
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Proposal
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  onClick={() => form.handleSubmit(handleSend)()}
                  disabled={isLoading}
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-white"
                  data-testid="button-send"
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

ProposalForm.displayName = "ProposalForm";

export default ProposalForm;
