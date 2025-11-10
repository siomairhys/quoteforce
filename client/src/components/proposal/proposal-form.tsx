import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Calendar, Calculator, Building2, Trash2, FileText, Mail, Save, Link2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { ProposalWithDetails, Client } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/utils";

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
  existingConditions: z.string().optional().or(z.literal("")),
  proposedSolution: z.string().optional().or(z.literal("")),
  valueProposition: z.string().optional().or(z.literal("")),
  projectLogistics: z.string().optional().or(z.literal("")),
  projectTimeline: z.string().optional().or(z.literal("")),
  serviceAgreementTitle: z.string().optional().or(z.literal("")),
  serviceAgreement: z.string().optional().or(z.literal("")),
  systemProcessTitle: z.string().optional().or(z.literal("")),
  systemProcess: z.string().optional().or(z.literal("")),
  warrantyInfo: z.string().optional().or(z.literal("")),
  // Standard fields
  validUntil: z.string().optional().or(z.literal("")),
  terms: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
  totalQuote: z.string().optional().or(z.literal("")),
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
  proposal?: ProposalWithDetails;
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
  onPreviewData?: (data: ProposalWithDetails) => void;
  proposalId?: string;
}

export interface ProposalFormRef {
  getCurrentFormData: () => ProposalWithDetails;
  submitSave: () => void;
  submitSend: () => void;
}

const ProposalForm = forwardRef<ProposalFormRef, ProposalFormProps>(({ proposal, urlPrefilledData, templateData, onSave, onSend, isLoading, onPreviewData, proposalId }, ref) => {
  const [signingLink, setSigningLink] = useState<string>("");
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [showGenerateQuoteDialog, setShowGenerateQuoteDialog] = useState(false);
  
  const [lineItems, setLineItems] = useState<LineItem[]>(proposal?.lineItems?.map(item => ({
    ...item,
    details: item.details || "",
    category: "Other",
    materialCost: "0",
    laborHours: "0",
    unit: item.unit || "ea",
    sortOrder: item.sortOrder || 0
  })) || []);

  useEffect(() => {
    if (proposal?.lineItems && proposal.lineItems.length > 0) {
      console.log("=== REHYDRATING LINE ITEMS ===");
      console.log("Proposal ID:", proposal.id);
      console.log("Line items from proposal:", proposal.lineItems);
      const rehydratedItems = proposal.lineItems.map(item => ({
        ...item,
        details: item.details || "",
        category: "Other",
        materialCost: "0",
        laborHours: "0",
        unit: item.unit || "ea",
        sortOrder: item.sortOrder || 0
      }));
      console.log("Rehydrated line items:", rehydratedItems);
      setLineItems(rehydratedItems);
    } else if (proposal) {
      console.log("=== NO LINE ITEMS TO REHYDRATE ===");
      console.log("Proposal ID:", proposal.id);
      console.log("Line items:", proposal.lineItems);
    }
  }, [proposal?.id]);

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

  // AI project context for all rich text editors
  const [aiProjectContext, setAiProjectContext] = useState<{
    clientName?: string;
    projectTitle?: string;
    total?: string;
  }>({});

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
      // Company fields should always come from current company settings, not from saved proposal data
      companyName: "",
      companyEmail: "",
      companyPhone: "",
      companyAddress: "",
      companyLogo: "",
      proposalTitle: proposal?.proposalTitle || templateData?.defaultProposalTitle || "",
      projectTitle: proposal?.projectTitle || "",
      executiveSummary: proposal?.executiveSummary || templateData?.defaultExecutiveSummary || "",
      scopeOverview: proposal?.scopeOverview || templateData?.defaultScopeTemplate || "",
      existingConditions: proposal?.existingConditions || templateData?.defaultExistingConditions || "",
      proposedSolution: proposal?.proposedSolution || templateData?.defaultProposedSolution || "",
      valueProposition: proposal?.valueProposition || templateData?.defaultValueProposition || "",
      projectLogistics: proposal?.projectLogistics || templateData?.defaultLogistics || "",
      projectTimeline: proposal?.projectTimeline || templateData?.defaultTimeline || "",
      serviceAgreementTitle: proposal?.serviceAgreementTitle || templateData?.defaultServiceAgreementTitle || "",
      serviceAgreement: proposal?.serviceAgreement || templateData?.defaultServiceAgreement || "",
      systemProcessTitle: proposal?.systemProcessTitle || templateData?.defaultSystemProcessTitle || "",
      systemProcess: proposal?.systemProcess || "",
      warrantyInfo: proposal?.warrantyInfo || templateData?.defaultWarranty || "",
      validUntil: proposal?.validUntil ? new Date(proposal.validUntil).toISOString().split('T')[0] : "",
      terms: proposal?.terms || templateData?.defaultTerms || "",
      notes: proposal?.notes || "",
      totalQuote: proposal?.total || "",
      laborRate: "50",
      materialMarkup: "15",
      taxRate: proposal?.taxRate?.toString() || "0",
      shippingCost: "0", // Proposals don't have shipping cost
      discountPercent: proposal?.discountPercent?.toString() || "0",
    },
  });

  // Reset form when proposal data loads (for edit mode)
  useEffect(() => {
    if (proposal && company) {
      console.log("Resetting form with proposal data:", proposal);
      console.log("Client data:", proposal.client);
      console.log("Company data:", company);
      
      // Use setTimeout to ensure the form is ready
      setTimeout(() => {
        // Build company address from current settings
        const currentCompanyAddress = [
          company.address,
          company.city,
          company.state,
          company.postalCode,
          company.country
        ].filter(Boolean).join(', ');

        form.reset({
          number: proposal.number || "",
          title: proposal.title || "",
          description: proposal.description || "",
          clientId: proposal.clientId || "",
          clientName: proposal.client?.name || "",
          clientEmail: proposal.client?.email || "",
          clientPhone: proposal.client?.phone || "",
          clientCompany: proposal.client?.company || "",
          clientAddress: proposal.client?.address || "",
          // Use CURRENT company settings, not saved proposal data
          companyName: company.autoPopulateFromSection ? (company.name || '') : '',
          companyEmail: company.autoPopulateFromSection ? (company.email || '') : '',
          companyPhone: company.autoPopulateFromSection ? (company.phone || '') : '',
          companyAddress: company.autoPopulateFromSection ? currentCompanyAddress : '',
          companyLogo: company.autoPopulateFromSection ? (company.logo || '') : '',
          proposalTitle: proposal.proposalTitle || "",
          projectTitle: proposal.projectTitle || "",
          executiveSummary: proposal.executiveSummary || "",
          scopeOverview: proposal.scopeOverview || "",
          existingConditions: proposal.existingConditions || "",
          proposedSolution: proposal.proposedSolution || "",
          valueProposition: proposal.valueProposition || "",
          projectLogistics: proposal.projectLogistics || "",
          projectTimeline: proposal.projectTimeline || "",
          serviceAgreementTitle: proposal.serviceAgreementTitle || "",
          serviceAgreement: proposal.serviceAgreement || "",
          systemProcessTitle: proposal.systemProcessTitle || "",
          systemProcess: proposal.systemProcess || "",
          warrantyInfo: proposal.warrantyInfo || "",
          validUntil: proposal.validUntil ? new Date(proposal.validUntil).toISOString().split('T')[0] : "",
          terms: proposal.terms || "",
          notes: proposal.notes || "",
          totalQuote: proposal.total || "",
          laborRate: "50",
          materialMarkup: "15",
          taxRate: proposal.taxRate?.toString() || "0",
          shippingCost: "0",
          discountPercent: proposal.discountPercent?.toString() || "0",
        });
        console.log("Form reset complete with current company data, values:", form.getValues());
      }, 0);
    }
  }, [proposal, company]);

  // Auto-populate company info when component mounts if setting is enabled
  // Also update company info for existing proposals to reflect latest settings
  useEffect(() => {
    if (company && company.autoPopulateFromSection) {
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
  }, [company, form]);

  // Apply template data when template is selected or clear when deselected
  useEffect(() => {
    if (!proposal) {
      if (templateData) {
        // Apply template data
        form.setValue('proposalTitle', templateData.defaultProposalTitle || '');
        form.setValue('executiveSummary', templateData.defaultExecutiveSummary || '');
        form.setValue('scopeOverview', templateData.defaultScopeTemplate || '');
        form.setValue('existingConditions', templateData.defaultExistingConditions || '');
        form.setValue('proposedSolution', templateData.defaultProposedSolution || '');
        form.setValue('valueProposition', templateData.defaultValueProposition || '');
        form.setValue('projectLogistics', templateData.defaultLogistics || '');
        form.setValue('projectTimeline', templateData.defaultTimeline || '');
        form.setValue('serviceAgreement', templateData.defaultServiceAgreement || '');
        form.setValue('warrantyInfo', templateData.defaultWarranty || '');
        form.setValue('terms', templateData.defaultTerms || '');
      } else {
        // Clear template fields when no template is selected (user chose "None")
        form.setValue('proposalTitle', '');
        form.setValue('executiveSummary', '');
        form.setValue('scopeOverview', '');
        form.setValue('existingConditions', '');
        form.setValue('proposedSolution', '');
        form.setValue('valueProposition', '');
        form.setValue('projectLogistics', '');
        form.setValue('projectTimeline', '');
        form.setValue('serviceAgreement', '');
        form.setValue('warrantyInfo', '');
        form.setValue('terms', '');
      }
    }
  }, [templateData, proposal, form]);

  // Watch form values for real-time calculations and AI context
  const watchedValues = form.watch();
  
  // Update AI context when form values change
  useEffect(() => {
    setAiProjectContext({
      clientName: watchedValues.clientName || watchedValues.clientCompany || 'Client',
      projectTitle: watchedValues.projectTitle || watchedValues.title || 'Project',
      total: watchedValues.totalQuote || '0',
    });
  }, [watchedValues.clientName, watchedValues.clientCompany, watchedValues.projectTitle, watchedValues.title, watchedValues.totalQuote]);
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
      existingConditions: formData.existingConditions || "",
      proposedSolution: formData.proposedSolution || "",
      valueProposition: formData.valueProposition || "",
      projectLogistics: formData.projectLogistics || "",
      projectTimeline: formData.projectTimeline || "",
      serviceAgreementTitle: formData.serviceAgreementTitle || "Roofing Service Agreement: Terms and Conditions",
      serviceAgreement: formData.serviceAgreement || "",
      systemProcessTitle: formData.systemProcessTitle || "System Process",
      systemProcess: formData.systemProcess || "",
      warrantyInfo: formData.warrantyInfo || "",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      total: formData.totalQuote && formData.totalQuote.trim() !== "" 
        ? parseFloat(formData.totalQuote).toFixed(2)
        : total.toFixed(2),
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
        proposalId: "preview",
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

  const handleGenerateSigningLink = async () => {
    if (!proposalId) {
      toast({
        title: "Error",
        description: "Please save the proposal first before generating a signing link.",
        variant: "destructive",
      });
      return;
    }

    setIsGeneratingLink(true);
    try {
      const response = await fetch(`/api/proposals/${proposalId}/generate-signing-link`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate signing link');
      }
      
      const data = await response.json();
      setSigningLink(data.signingUrl);
      
      // Copy to clipboard
      await navigator.clipboard.writeText(data.signingUrl);
      
      toast({
        title: "Signing link generated!",
        description: "Link has been copied to your clipboard.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate signing link",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingLink(false);
    }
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

    const manualTotal = formData.totalQuote && formData.totalQuote.trim() !== "" 
      ? parseFloat(formData.totalQuote).toFixed(2)
      : total.toFixed(2);

    const proposalData = {
      ...formData,
      clientId: formData.clientId || undefined, // Don't send empty string
      status: "draft",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      total: manualTotal,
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
    console.log(">>> ProposalForm handleSend called - preparing to send to Traffic");
    console.log(">>> Form data:", formData);
    console.log(">>> Line items count:", lineItems.length);
    
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const manualTotal = formData.totalQuote && formData.totalQuote.trim() !== "" 
      ? parseFloat(formData.totalQuote).toFixed(2)
      : total.toFixed(2);

    const proposalData = {
      ...formData,
      clientId: formData.clientId || undefined, // Don't send empty string
      status: "pending",
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      total: manualTotal,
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

  // Generate quote from proposal mutation
  const generateQuoteMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      const response = await apiRequest("POST", `/api/proposals/${proposalId}/generate-quote`, {});
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Quote created!",
        description: `Quote ${data.quoteNumber} has been created from this proposal`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      // Redirect to the new quote
      window.location.href = `/quotes/${data.quoteId}/edit`;
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating quote",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleGenerateQuote = () => {
    if (proposal?.id) {
      if (proposal?.quoteId) {
        // Already has a linked quote - just navigate to it
        window.location.href = `/quotes/${proposal.quoteId}/edit`;
      } else {
        setShowGenerateQuoteDialog(true);
      }
    } else {
      toast({
        title: "Save proposal first",
        description: "Please save the proposal before generating a quote",
        variant: "destructive",
      });
    }
  };

  const confirmGenerateQuote = () => {
    if (proposal?.id) {
      generateQuoteMutation.mutate(proposal.id);
      setShowGenerateQuoteDialog(false);
    }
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
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Provide a high-level overview of the proposal, key objectives, and expected outcomes..."
                            fieldType="executiveSummary"
                            fieldLabel="Executive Summary"
                            projectContext={aiProjectContext}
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
                        <FormLabel>I. Project Scope and Location</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Describe the project scope, location, size, and key details..."
                            fieldType="scopeOverview"
                            fieldLabel="I. Project Scope and Location"
                            projectContext={aiProjectContext}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="existingConditions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>II. Evaluation of Existing Conditions and Critical Failure</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Describe the current state, existing conditions, critical issues, and failure points..."
                            fieldType="existingConditions"
                            fieldLabel="II. Evaluation of Existing Conditions and Critical Failure"
                            projectContext={aiProjectContext}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="proposedSolution"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>III. Proposed Solution and Approach</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Detail your proposed solution, methodology, stages, and approach to solving the identified issues..."
                            fieldType="proposedSolution"
                            fieldLabel="III. Proposed Solution and Approach"
                            projectContext={aiProjectContext}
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
                        <FormLabel>IV. Partnership and Strategic Value Proposition</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Explain the strategic value, partnership benefits, and why your solution is the best choice..."
                            fieldType="valueProposition"
                            fieldLabel="IV. Partnership and Strategic Value Proposition"
                            projectContext={aiProjectContext}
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
                        <FormLabel>V. Project Logistics and Requirements</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Detail the project logistics, requirements, coordination needs, and operational considerations..."
                            fieldType="projectLogistics"
                            fieldLabel="V. Project Logistics and Requirements"
                            projectContext={aiProjectContext}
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
                        <FormLabel>VI. Project Timeline and Completion</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Outline the project timeline, key milestones, and completion schedule..."
                            fieldType="projectTimeline"
                            fieldLabel="VI. Project Timeline and Completion"
                            projectContext={aiProjectContext}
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
                        <FormLabel>IX. Product and Workmanship Warranty</FormLabel>
                        <FormControl>
                          <RichTextEditor
                            value={field.value || ''}
                            onChange={field.onChange}
                            placeholder="Describe product warranties, workmanship guarantees, and coverage details..."
                            fieldType="warrantyInfo"
                            fieldLabel="IX. Product and Workmanship Warranty"
                            projectContext={aiProjectContext}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>
              </Tabs>
            </div>

            {/* Financial Summary Section */}
            <div className="px-8 py-6 border-b border-gray-200">
              <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-6">
                VII. Financial Summary and Payment Terms
              </h2>
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="totalQuote"
                  render={({ field }) => {
                    const [isFocused, setIsFocused] = useState(false);
                    
                    const displayValue = isFocused 
                      ? field.value || ''
                      : field.value && field.value !== '' 
                        ? formatCurrency(parseFloat(field.value.replace(/,/g, ''))) 
                        : '';

                    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                      const inputValue = e.target.value;
                      const numericValue = inputValue.replace(/[^0-9.]/g, '');
                      const parts = numericValue.split('.');
                      const sanitized = parts.length > 2 
                        ? parts[0] + '.' + parts.slice(1).join('') 
                        : numericValue;
                      field.onChange(sanitized);
                    };

                    return (
                      <FormItem>
                        <FormLabel>Total Project Quote ($)</FormLabel>
                        <FormControl>
                          <Input
                            type="text"
                            placeholder="Enter total project amount (e.g., 15,000.00)"
                            value={displayValue}
                            onChange={handleChange}
                            onFocus={() => setIsFocused(true)}
                            onBlur={() => {
                              setIsFocused(false);
                              field.onBlur();
                            }}
                            name={field.name}
                            className="max-w-md border-gray-300 focus:border-primary"
                            data-testid="input-total-quote"
                          />
                        </FormControl>
                        <p className="text-xs text-gray-500 mt-1">Enter the total project cost that will appear in the proposal</p>
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name="terms"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Schedule</FormLabel>
                      <FormControl>
                        <RichTextEditor
                          value={field.value || ''}
                          onChange={field.onChange}
                          placeholder="Enter payment terms and schedule (e.g., 30% deposit, 40% at midpoint, 30% upon completion)..."
                          fieldType="terms"
                          fieldLabel="Payment Schedule"
                          projectContext={aiProjectContext}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Roofing Service Agreement Section */}
            <div className="px-8 py-6 border-b border-gray-200">
              <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-6">
                Service Agreement
              </h2>
              
              <FormField
                control={form.control}
                name="serviceAgreementTitle"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Section Title</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="e.g., Roofing Service Agreement: Terms and Conditions"
                        data-testid="input-service-agreement-title"
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-1">This title will appear in the proposal and PDF</p>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="serviceAgreement"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agreement Content</FormLabel>
                    <FormControl>
                      <RichTextEditor
                        value={field.value || ''}
                        onChange={field.onChange}
                        placeholder="Detailed service agreement terms, product description, warranty details, application guidelines, payment terms, liability, termination, governing law, entire agreement..."
                        fieldType="serviceAgreement"
                        fieldLabel="Service Agreement Content"
                        projectContext={aiProjectContext}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* System Process Section */}
            <div className="px-8 py-6 border-b border-gray-200">
              <h2 className="text-sm font-bold text-gray-600 uppercase tracking-wider mb-6">
                System Process
              </h2>
              
              <FormField
                control={form.control}
                name="systemProcessTitle"
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>Section Title</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="e.g., System Process, PermaBest System, Installation Process"
                        data-testid="input-system-process-title"
                      />
                    </FormControl>
                    <p className="text-xs text-gray-500 mt-1">This title will appear in the proposal and PDF</p>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="systemProcess"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Process Content</FormLabel>
                    <FormControl>
                      <RichTextEditor
                        value={field.value || ''}
                        onChange={field.onChange}
                        placeholder="Describe your system process stages (e.g., PermaBest System: Engineered in Four Critical Stages). Include preparation, flashing, coating, and completion steps..."
                        fieldType="systemProcess"
                        fieldLabel="System Process Content"
                        projectContext={aiProjectContext}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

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
                {/* Generate Signing Link - Only shown for existing proposals */}
                {proposalId && (
                  <Button
                    type="button"
                    onClick={handleGenerateSigningLink}
                    disabled={isGeneratingLink}
                    variant="outline"
                    size="lg"
                    className="border-purple-300 hover:border-purple-600 text-purple-700"
                    data-testid="button-generate-signing-link"
                  >
                    {isGeneratingLink ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-400 border-t-transparent mr-2" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4 mr-2" />
                        Generate New Signing Link
                      </>
                    )}
                  </Button>
                )}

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
                  onClick={handleGenerateQuote}
                  disabled={generateQuoteMutation.isPending}
                  variant="outline"
                  size="lg"
                  className="border-blue-300 hover:border-blue-600 text-blue-700"
                  data-testid="button-generate-quote"
                >
                  {generateQuoteMutation.isPending ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-400 border-t-transparent mr-2" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4 mr-2" />
                      {proposal?.quoteId ? 'View Quote' : 'Generate Quote'}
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

      {/* Generate Quote Confirmation Dialog */}
      <AlertDialog open={showGenerateQuoteDialog} onOpenChange={setShowGenerateQuoteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Generate Quote from Proposal?</AlertDialogTitle>
            <AlertDialogDescription>
              This will create a new quote with the same client, line items, and pricing as this proposal.
              The quote will be simpler and ready for client signature and payment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4 p-4 bg-muted rounded-md">
            <p className="text-sm font-semibold mb-2">What will be copied:</p>
            <ul className="text-sm space-y-1 list-disc list-inside">
              <li>Client information</li>
              <li>All line items and pricing</li>
              <li>Terms and payment schedule</li>
              <li>Notes</li>
            </ul>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmGenerateQuote} data-testid="button-confirm-generate-quote">
              <FileText className="h-4 w-4 mr-2" />
              Generate Quote
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});

ProposalForm.displayName = "ProposalForm";

export default ProposalForm;
