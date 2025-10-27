import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { Plus, Copy, Edit, Trash2, FileText, Building, Wrench, Code, Palette, Calculator, Truck, Save, Building2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { insertProposalTemplateSchema } from "@shared/schema";
import { z } from "zod";

// Quote Template Types
interface TemplateLineItem {
  description: string;
  details: string;
  category: string;
  quantity: string;
  unitPrice: string;
  unit: string;
}

interface QuoteTemplate {
  id: string;
  name: string;
  industry: string;
  description: string;
  icon: any;
  color: string;
  terms: string;
  lineItems: TemplateLineItem[];
  laborRate: string;
  materialMarkup: string;
  taxRate: string;
}

const industryIcons = {
  "Construction": Building,
  "Web Development": Code,
  "Design": Palette,
  "Consulting": Calculator,
  "Transportation": Truck,
  "General Services": Wrench,
};

const predefinedTemplates: QuoteTemplate[] = [
  {
    id: "construction-residential",
    name: "Residential Construction",
    industry: "Construction",
    description: "Template for residential construction projects including foundation, framing, and finishing work",
    icon: Building,
    color: "bg-orange-100 text-orange-700 border-orange-200",
    laborRate: "45",
    materialMarkup: "20",
    taxRate: "8.5",
    terms: "Payment terms: 30% down payment, 40% at rough-in completion, 30% upon final completion. All materials included unless specified.",
    lineItems: [
      { description: "Site Preparation & Excavation", details: "Site clearing, excavation, and grading", category: "Labor", quantity: "1", unitPrice: "2500", unit: "project" },
      { description: "Foundation & Concrete Work", details: "Concrete foundation, footings, and slab", category: "Materials", quantity: "40", unitPrice: "150", unit: "cubic yards" },
      { description: "Framing & Structural Work", details: "Wood framing, trusses, and structural elements", category: "Labor", quantity: "80", unitPrice: "55", unit: "hours" },
    ]
  },
  {
    id: "construction-commercial",
    name: "Commercial Construction",
    industry: "Construction",
    description: "Large-scale commercial building projects with structural steel, HVAC, and electrical systems",
    icon: Building,
    color: "bg-orange-100 text-orange-700 border-orange-200",
    laborRate: "65",
    materialMarkup: "18",
    taxRate: "8.5",
    terms: "Payment terms: 20% down, 30% at foundation completion, 30% at rough-in, 20% upon final completion.",
    lineItems: [
      { description: "Structural Steel Framework", details: "Steel beams, columns, and structural support", category: "Materials", quantity: "50", unitPrice: "3500", unit: "tons" },
      { description: "HVAC System Installation", details: "Commercial heating, ventilation, and AC system", category: "Labor", quantity: "120", unitPrice: "85", unit: "hours" },
      { description: "Electrical Distribution System", details: "Main panel, wiring, and distribution", category: "Labor", quantity: "160", unitPrice: "90", unit: "hours" },
    ]
  },
  {
    id: "landscaping-residential",
    name: "Residential Landscaping",
    industry: "General Services",
    description: "Complete landscaping design and installation for residential properties",
    icon: Wrench,
    color: "bg-green-100 text-green-700 border-green-200",
    laborRate: "40",
    materialMarkup: "35",
    taxRate: "7",
    terms: "Payment terms: 40% deposit, 30% at material delivery, 30% upon completion.",
    lineItems: [
      { description: "Landscape Design & Planning", details: "Site analysis, design concept, and planting plan", category: "Consulting", quantity: "8", unitPrice: "75", unit: "hours" },
      { description: "Plant Materials", details: "Trees, shrubs, flowers, and ground cover", category: "Materials", quantity: "1", unitPrice: "2500", unit: "package" },
      { description: "Irrigation System Installation", details: "Sprinkler system with timer and zones", category: "Labor", quantity: "12", unitPrice: "55", unit: "hours" },
    ]
  },
  {
    id: "web-development-ecommerce",
    name: "E-Commerce Website Development",
    industry: "Web Development",
    description: "Complete e-commerce website with payment integration, product management, and responsive design",
    icon: Code,
    color: "bg-primary/10 text-primary border-primary/20",
    laborRate: "85",
    materialMarkup: "15",
    taxRate: "0",
    terms: "Payment terms: 50% upfront, 25% at milestone completion, 25% upon delivery. Includes 3 months support.",
    lineItems: [
      { description: "UI/UX Design & Wireframing", details: "User interface design, wireframes, and prototypes", category: "Design", quantity: "40", unitPrice: "75", unit: "hours" },
      { description: "Frontend Development", details: "React/Next.js frontend with responsive design", category: "Development", quantity: "80", unitPrice: "85", unit: "hours" },
      { description: "Payment Gateway Integration", details: "Stripe/PayPal integration and checkout process", category: "Development", quantity: "20", unitPrice: "95", unit: "hours" },
    ]
  },
  {
    id: "design-branding",
    name: "Complete Brand Identity Package",
    industry: "Design",
    description: "Logo design, brand guidelines, marketing materials, and digital assets",
    icon: Palette,
    color: "bg-purple-100 text-purple-700 border-purple-200",
    laborRate: "70",
    materialMarkup: "25",
    taxRate: "0",
    terms: "Payment terms: 50% upfront, 50% upon final delivery. Includes 3 rounds of revisions.",
    lineItems: [
      { description: "Brand Discovery & Research", details: "Market research, competitor analysis, and brand positioning", category: "Consulting", quantity: "16", unitPrice: "70", unit: "hours" },
      { description: "Logo Design & Concepts", details: "Multiple logo concepts and refinements", category: "Design", quantity: "24", unitPrice: "75", unit: "hours" },
      { description: "Brand Guidelines Document", details: "Typography, colors, usage guidelines, and brand standards", category: "Design", quantity: "12", unitPrice: "70", unit: "hours" },
    ]
  },
  {
    id: "consulting-business",
    name: "Business Strategy Consulting",
    industry: "Consulting",
    description: "Comprehensive business analysis, strategy development, and implementation planning",
    icon: Calculator,
    color: "bg-green-100 text-green-700 border-green-200",
    laborRate: "150",
    materialMarkup: "10",
    taxRate: "0",
    terms: "Payment terms: 30% upfront, 35% at mid-project milestone, 35% upon completion.",
    lineItems: [
      { description: "Business Analysis & Assessment", details: "Current state analysis, SWOT analysis, and performance review", category: "Analysis", quantity: "20", unitPrice: "150", unit: "hours" },
      { description: "Strategy Development", details: "Strategic planning, goal setting, and roadmap creation", category: "Strategy", quantity: "24", unitPrice: "160", unit: "hours" },
      { description: "Implementation Planning", details: "Action plans, timelines, and resource allocation", category: "Planning", quantity: "12", unitPrice: "150", unit: "hours" },
    ]
  },
  {
    id: "transportation-moving",
    name: "Residential Moving Services",
    industry: "Transportation",
    description: "Complete moving package including packing, transportation, and unpacking services",
    icon: Truck,
    color: "bg-yellow-100 text-yellow-700 border-yellow-200",
    laborRate: "35",
    materialMarkup: "30",
    taxRate: "6",
    terms: "Payment terms: 25% deposit required, balance due upon completion.",
    lineItems: [
      { description: "Packing Services", details: "Professional packing of household items with quality materials", category: "Labor", quantity: "8", unitPrice: "40", unit: "hours" },
      { description: "Loading & Transportation", details: "Loading, transportation, and unloading services", category: "Transportation", quantity: "6", unitPrice: "120", unit: "hours" },
      { description: "Unpacking Services", details: "Unpacking and basic placement of items", category: "Labor", quantity: "6", unitPrice: "35", unit: "hours" },
    ]
  },
  {
    id: "maintenance-hvac",
    name: "HVAC System Installation",
    industry: "General Services",
    description: "Complete HVAC system installation, maintenance, and repair services",
    icon: Wrench,
    color: "bg-gray-100 text-gray-700 border-gray-200",
    laborRate: "65",
    materialMarkup: "25",
    taxRate: "7",
    terms: "Payment terms: 30% down payment, 70% upon completion. Includes 2-year warranty.",
    lineItems: [
      { description: "System Design & Assessment", details: "Load calculation, ductwork design, and system sizing", category: "Consulting", quantity: "4", unitPrice: "85", unit: "hours" },
      { description: "HVAC Unit Supply", details: "High-efficiency heating and cooling unit", category: "Equipment", quantity: "1", unitPrice: "4500", unit: "unit" },
      { description: "Installation & Setup", details: "Professional installation, connection, and system setup", category: "Labor", quantity: "16", unitPrice: "65", unit: "hours" },
    ]
  },
  {
    id: "marketing-digital",
    name: "Digital Marketing Campaign",
    industry: "Design",
    description: "Comprehensive digital marketing strategy including SEO, social media, and content creation",
    icon: Palette,
    color: "bg-pink-100 text-pink-700 border-pink-200",
    laborRate: "80",
    materialMarkup: "20",
    taxRate: "0",
    terms: "Payment terms: 50% upfront, 25% at mid-campaign, 25% upon completion.",
    lineItems: [
      { description: "Marketing Strategy Development", details: "Market analysis, target audience research, campaign planning", category: "Strategy", quantity: "20", unitPrice: "90", unit: "hours" },
      { description: "SEO Optimization", details: "Keyword research, on-page optimization, link building", category: "Marketing", quantity: "30", unitPrice: "75", unit: "hours" },
      { description: "Social Media Management", details: "Content creation, posting schedule, community engagement", category: "Marketing", quantity: "40", unitPrice: "65", unit: "hours" },
    ]
  },
  {
    id: "it-network-setup",
    name: "IT Network Infrastructure Setup",
    industry: "Web Development",
    description: "Complete business network infrastructure including servers, security, and workstations",
    icon: Code,
    color: "bg-indigo-100 text-indigo-700 border-indigo-200",
    laborRate: "95",
    materialMarkup: "22",
    taxRate: "8",
    terms: "Payment terms: 40% down, 30% at equipment installation, 30% upon completion.",
    lineItems: [
      { description: "Network Assessment & Planning", details: "Site survey, infrastructure planning, security analysis", category: "Consulting", quantity: "16", unitPrice: "110", unit: "hours" },
      { description: "Server Hardware & Licensing", details: "Server equipment, operating systems, and software licenses", category: "Equipment", quantity: "1", unitPrice: "8500", unit: "package" },
      { description: "Installation & Configuration", details: "Hardware setup, network configuration, and system integration", category: "Labor", quantity: "40", unitPrice: "95", unit: "hours" },
    ]
  },
  {
    id: "catering-event",
    name: "Corporate Event Catering",
    industry: "General Services",
    description: "Full-service catering for corporate events, meetings, and conferences",
    icon: Wrench,
    color: "bg-yellow-100 text-yellow-700 border-yellow-200",
    laborRate: "35",
    materialMarkup: "45",
    taxRate: "8",
    terms: "Payment terms: 25% deposit at booking, 50% one week before event, 25% day of event.",
    lineItems: [
      { description: "Menu Planning & Consultation", details: "Custom menu design, dietary accommodations, tastings", category: "Consulting", quantity: "4", unitPrice: "75", unit: "hours" },
      { description: "Food & Beverage", details: "Appetizers, entrees, desserts, and beverages for 100 guests", category: "Materials", quantity: "100", unitPrice: "45", unit: "person" },
      { description: "Service Staff", details: "Servers, bartenders, and event coordinators", category: "Labor", quantity: "24", unitPrice: "35", unit: "hours" },
    ]
  },
  {
    id: "photography-wedding",
    name: "Wedding Photography Package",
    industry: "Design",
    description: "Complete wedding photography coverage with engagement session and digital delivery",
    icon: Palette,
    color: "bg-purple-100 text-purple-700 border-purple-200",
    laborRate: "150",
    materialMarkup: "30",
    taxRate: "0",
    terms: "Payment terms: 30% non-refundable deposit at booking, 40% two weeks before event, 30% upon delivery.",
    lineItems: [
      { description: "Engagement Photo Session", details: "1-hour session at location of choice with 25 edited images", category: "Photography", quantity: "1", unitPrice: "400", unit: "session" },
      { description: "Wedding Day Coverage", details: "8 hours of professional photography coverage", category: "Photography", quantity: "8", unitPrice: "200", unit: "hours" },
      { description: "Photo Editing & Retouching", details: "Professional editing of 400+ images", category: "Post-Production", quantity: "20", unitPrice: "75", unit: "hours" },
    ]
  },
  {
    id: "cleaning-commercial",
    name: "Commercial Cleaning Services",
    industry: "General Services",
    description: "Regular commercial office cleaning and janitorial services",
    icon: Wrench,
    color: "bg-teal-100 text-teal-700 border-teal-200",
    laborRate: "25",
    materialMarkup: "40",
    taxRate: "7",
    terms: "Payment terms: Monthly recurring billing. 30-day notice for cancellation.",
    lineItems: [
      { description: "Office Space Cleaning", details: "Vacuum, dust, empty trash, sanitize surfaces (5,000 sq ft)", category: "Labor", quantity: "12", unitPrice: "30", unit: "hours/week" },
      { description: "Restroom Sanitation", details: "Deep cleaning and sanitization of all restrooms", category: "Labor", quantity: "3", unitPrice: "35", unit: "hours/week" },
      { description: "Floor Care", details: "Mopping, buffing, and floor maintenance", category: "Labor", quantity: "4", unitPrice: "28", unit: "hours/week" },
    ]
  },
  {
    id: "app-mobile-development",
    name: "Mobile App Development",
    industry: "Web Development",
    description: "Native iOS and Android mobile application development from concept to launch",
    icon: Code,
    color: "bg-primary/10 text-primary border-primary/20",
    laborRate: "110",
    materialMarkup: "10",
    taxRate: "0",
    terms: "Payment terms: 30% at project start, 40% at beta release, 30% upon final delivery.",
    lineItems: [
      { description: "Requirements & Planning", details: "Feature definition, wireframes, technical architecture", category: "Planning", quantity: "40", unitPrice: "100", unit: "hours" },
      { description: "iOS Development", details: "Native iOS app development in Swift", category: "Development", quantity: "120", unitPrice: "115", unit: "hours" },
      { description: "Android Development", details: "Native Android app development in Kotlin", category: "Development", quantity: "120", unitPrice: "115", unit: "hours" },
    ]
  },
];

// Proposal Template Form Schema
const proposalTemplateFormSchema = insertProposalTemplateSchema.omit({ userId: true }).extend({
  name: z.string().min(1, "Template name is required"),
});

type ProposalTemplateForm = z.infer<typeof proposalTemplateFormSchema>;

export default function TemplatesPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("quotes");
  
  // Fetch custom quote templates from backend
  const { data: customTemplatesData } = useQuery({
    queryKey: ["/api/quote-templates"],
  });

  const customTemplates = (customTemplatesData as any)?.templates || [];
  
  // Quote Templates State
  const [quoteTemplates, setQuoteTemplates] = useState<QuoteTemplate[]>(predefinedTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState<QuoteTemplate | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState<string>("all");

  // Update quoteTemplates when custom templates are loaded
  useEffect(() => {
    const allQuoteTemplates = [...predefinedTemplates, ...customTemplates];
    setQuoteTemplates(allQuoteTemplates);
  }, [customTemplates]);
  const [newTemplate, setNewTemplate] = useState<Partial<QuoteTemplate>>({
    name: "",
    industry: "",
    description: "",
    laborRate: "50",
    materialMarkup: "15",
    taxRate: "0",
    terms: "",
    lineItems: []
  });

  // Proposal Templates State
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showProposalEditor, setShowProposalEditor] = useState(false);

  const { data: proposalTemplatesData, isLoading: proposalTemplatesLoading } = useQuery({
    queryKey: ["/api/proposal-templates"],
  });

  const proposalTemplates = (proposalTemplatesData as any)?.templates || [];

  const proposalForm = useForm<ProposalTemplateForm>({
    resolver: zodResolver(proposalTemplateFormSchema),
    defaultValues: {
      name: "",
      description: "",
      companyTagline: "",
      defaultProposalTitle: "",
      defaultExecutiveSummary: "",
      defaultScopeTemplate: "",
      defaultExistingConditions: "",
      defaultProposedSolution: "",
      defaultValueProposition: "",
      defaultLogistics: "",
      defaultTimeline: "",
      defaultServiceAgreement: "",
      defaultWarranty: "",
      defaultTerms: "",
      isDefault: false,
    },
  });

  // Proposal Template Mutations
  const saveProposalMutation = useMutation({
    mutationFn: async (data: ProposalTemplateForm) => {
      if (editingTemplate?.id) {
        return apiRequest("PUT", `/api/proposal-templates/${editingTemplate.id}`, data);
      } else {
        return apiRequest("POST", "/api/proposal-templates", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Proposal template saved successfully",
      });
      setShowProposalEditor(false);
      setEditingTemplate(null);
      proposalForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save proposal template",
        variant: "destructive",
      });
    },
  });

  const cloneProposalMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return apiRequest("POST", `/api/proposal-templates/${templateId}/clone`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Proposal template cloned successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clone proposal template",
        variant: "destructive",
      });
    },
  });

  const deleteProposalMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return apiRequest("DELETE", `/api/proposal-templates/${templateId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Proposal template deleted successfully",
      });
      setDeleteConfirmId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete proposal template",
        variant: "destructive",
      });
    },
  });

  const setDefaultProposalMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return apiRequest("PUT", `/api/proposal-templates/${templateId}`, { isDefault: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Default proposal template updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to set default proposal template",
        variant: "destructive",
      });
    },
  });

  // Quote Template Handlers
  const industries = ["all", ...Array.from(new Set(quoteTemplates.map(t => t.industry)))];
  const filteredTemplates = selectedIndustry === "all" 
    ? quoteTemplates 
    : quoteTemplates.filter(t => t.industry === selectedIndustry);

  const handleUseQuoteTemplate = (template: QuoteTemplate) => {
    const templateData = {
      title: `${template.name} Project`,
      serviceType: template.industry,
      specifications: template.description,
      terms: template.terms,
      laborRate: template.laborRate,
      materialMarkup: template.materialMarkup,
      taxRate: template.taxRate,
      lineItems: template.lineItems
    };
    
    localStorage.setItem('quoteTemplate', JSON.stringify(templateData));
    toast({ title: `Template "${template.name}" loaded`, description: "Redirecting to quote creation..." });
    
    setTimeout(() => {
      window.location.href = '/quotes/new';
    }, 1000);
  };

  const handleCreateQuoteTemplate = () => {
    if (!newTemplate.name || !newTemplate.industry) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    const template: QuoteTemplate = {
      id: Date.now().toString(),
      name: newTemplate.name!,
      industry: newTemplate.industry!,
      description: newTemplate.description || "",
      icon: industryIcons[newTemplate.industry as keyof typeof industryIcons] || Wrench,
      color: "bg-gray-100 text-gray-700 border-gray-200",
      laborRate: newTemplate.laborRate || "50",
      materialMarkup: newTemplate.materialMarkup || "15",
      taxRate: newTemplate.taxRate || "0",
      terms: newTemplate.terms || "",
      lineItems: newTemplate.lineItems || []
    };

    setQuoteTemplates([...quoteTemplates, template]);
    setIsCreateDialogOpen(false);
    setNewTemplate({
      name: "",
      industry: "",
      description: "",
      laborRate: "50",
      materialMarkup: "15",
      taxRate: "0",
      terms: "",
      lineItems: []
    });
    toast({ title: "Quote template created successfully" });
  };

  const handleDeleteQuoteTemplate = (templateId: string) => {
    setQuoteTemplates(quoteTemplates.filter(t => t.id !== templateId));
    toast({ title: "Quote template deleted successfully" });
  };

  const handleDuplicateQuoteTemplate = (template: QuoteTemplate) => {
    const duplicated: QuoteTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (Copy)`
    };
    setQuoteTemplates([...quoteTemplates, duplicated]);
    toast({ title: "Quote template duplicated successfully" });
  };

  // Proposal Template Handlers
  const handleCreateProposalTemplate = () => {
    proposalForm.reset({
      name: "",
      description: "",
      companyTagline: "",
      defaultProposalTitle: "",
      defaultExecutiveSummary: "",
      defaultScopeTemplate: "",
      defaultExistingConditions: "",
      defaultProposedSolution: "",
      defaultValueProposition: "",
      defaultLogistics: "",
      defaultTimeline: "",
      defaultServiceAgreement: "",
      defaultWarranty: "",
      defaultTerms: "",
      isDefault: false,
    });
    setEditingTemplate(null);
    setShowProposalEditor(true);
  };

  const handleEditProposalTemplate = (template: any) => {
    proposalForm.reset(template);
    setEditingTemplate(template);
    setShowProposalEditor(true);
  };

  const handleUseProposalTemplate = (template: any) => {
    // Store template data in localStorage with the correct keys that ProposalForm expects
    const templateData = {
      defaultProposalTitle: template.defaultProposalTitle || "",
      defaultExecutiveSummary: template.defaultExecutiveSummary || "",
      defaultScopeTemplate: template.defaultScopeTemplate || "",
      defaultExistingConditions: template.defaultExistingConditions || "",
      defaultProposedSolution: template.defaultProposedSolution || "",
      defaultValueProposition: template.defaultValueProposition || "",
      defaultLogistics: template.defaultLogistics || "",
      defaultTimeline: template.defaultTimeline || "",
      defaultServiceAgreement: template.defaultServiceAgreement || "",
      defaultWarranty: template.defaultWarranty || "",
      defaultTerms: template.defaultTerms || "",
      companyTagline: template.companyTagline || "",
    };
    
    localStorage.setItem('proposalTemplateData', JSON.stringify(templateData));
    
    // Navigate to new proposal page
    setLocation('/proposals/new');
  };

  const handleCloneProposalTemplate = (templateId: string) => {
    cloneProposalMutation.mutate(templateId);
  };

  const handleDeleteProposalTemplate = (templateId: string) => {
    setDeleteConfirmId(templateId);
  };

  const handleSetDefaultProposalTemplate = (templateId: string) => {
    setDefaultProposalMutation.mutate(templateId);
  };

  const onProposalSubmit = (data: ProposalTemplateForm) => {
    saveProposalMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground" data-testid="page-title">
            Templates
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage quote and proposal templates for faster document creation
          </p>
        </div>
      </div>

      {/* Tabs for Quote and Proposal Templates */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="quotes" data-testid="tab-quote-templates">Quote Templates</TabsTrigger>
          <TabsTrigger value="proposals" data-testid="tab-proposal-templates">Proposal Templates</TabsTrigger>
        </TabsList>

        {/* Quote Templates Tab */}
        <TabsContent value="quotes" className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Professional quote templates for different industries and project types
            </p>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90" data-testid="button-new-quote-template">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Quote Template
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create New Quote Template</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Template Name *</Label>
                      <Input
                        id="name"
                        value={newTemplate.name || ""}
                        onChange={(e) => setNewTemplate({...newTemplate, name: e.target.value})}
                        placeholder="Enter template name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="industry">Industry *</Label>
                      <Select 
                        value={newTemplate.industry || ""} 
                        onValueChange={(value) => setNewTemplate({...newTemplate, industry: value})}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(industryIcons).map(industry => (
                            <SelectItem key={industry} value={industry}>{industry}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newTemplate.description || ""}
                      onChange={(e) => setNewTemplate({...newTemplate, description: e.target.value})}
                      placeholder="Describe what this template is for"
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="laborRate">Labor Rate ($/hr)</Label>
                      <Input
                        id="laborRate"
                        type="number"
                        value={newTemplate.laborRate || ""}
                        onChange={(e) => setNewTemplate({...newTemplate, laborRate: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="materialMarkup">Material Markup (%)</Label>
                      <Input
                        id="materialMarkup"
                        type="number"
                        value={newTemplate.materialMarkup || ""}
                        onChange={(e) => setNewTemplate({...newTemplate, materialMarkup: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="taxRate">Tax Rate (%)</Label>
                      <Input
                        id="taxRate"
                        type="number"
                        value={newTemplate.taxRate || ""}
                        onChange={(e) => setNewTemplate({...newTemplate, taxRate: e.target.value})}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="terms">Terms & Conditions</Label>
                    <Textarea
                      id="terms"
                      value={newTemplate.terms || ""}
                      onChange={(e) => setNewTemplate({...newTemplate, terms: e.target.value})}
                      placeholder="Enter default terms and conditions"
                      rows={4}
                    />
                  </div>
                  <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateQuoteTemplate}>
                      Create Template
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Industry Filter */}
          <div className="flex flex-wrap gap-2">
            {industries.map(industry => (
              <Button
                key={industry}
                variant={selectedIndustry === industry ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedIndustry(industry)}
                className="capitalize"
              >
                {industry === "all" ? "All Industries" : industry}
              </Button>
            ))}
          </div>

          {/* Quote Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => {
              const IconComponent = template.icon;
              return (
                <Card key={template.id} className="hover:shadow-lg transition-shadow duration-200">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${template.color}`}>
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{template.name}</CardTitle>
                          <Badge variant="secondary" className="text-xs">
                            {template.industry}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-gray-600 line-clamp-3">
                      {template.description}
                    </p>
                    
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-medium">${template.laborRate}/hr</div>
                        <div className="text-gray-500">Labor Rate</div>
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-medium">{template.materialMarkup}%</div>
                        <div className="text-gray-500">Markup</div>
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-medium">{template.lineItems.length}</div>
                        <div className="text-gray-500">Items</div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        className="flex-1" 
                        onClick={() => handleUseQuoteTemplate(template)}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Use Template
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDuplicateQuoteTemplate(template)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      {!predefinedTemplates.find(pt => pt.id === template.id) && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleDeleteQuoteTemplate(template.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredTemplates.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">No templates found</h3>
              <p className="text-gray-500 mb-6">
                {selectedIndustry === "all" 
                  ? "Create your first template to get started"
                  : `No templates found for ${selectedIndustry}`
                }
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Template
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Proposal Templates Tab */}
        <TabsContent value="proposals" className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Manage comprehensive proposal templates. System templates can be cloned and customized.
            </p>
            <Button onClick={handleCreateProposalTemplate} data-testid="button-create-proposal-template">
              <Plus className="mr-2 h-4 w-4" />
              Create Proposal Template
            </Button>
          </div>

          {proposalTemplatesLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading proposal templates...</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {proposalTemplates.map((template: any) => (
                <Card key={template.id} className="relative" data-testid={`card-proposal-template-${template.id}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2 flex-wrap">
                          {template.name}
                          {template.isSystemTemplate && (
                            <Badge variant="secondary" data-testid={`badge-system-${template.id}`}>System</Badge>
                          )}
                          {template.isDefault && (
                            <Badge variant="default" data-testid={`badge-default-${template.id}`}>Default</Badge>
                          )}
                        </CardTitle>
                        {template.description && (
                          <CardDescription className="mt-2">
                            {template.description}
                          </CardDescription>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      <Button 
                        variant="default" 
                        size="sm" 
                        onClick={() => handleUseProposalTemplate(template)}
                        className="bg-primary hover:bg-primary/90"
                        data-testid={`button-use-proposal-${template.id}`}
                      >
                        <FileText className="mr-1 h-3 w-3" />
                        Use Template
                      </Button>
                      {!template.isSystemTemplate && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleEditProposalTemplate(template)}
                          data-testid={`button-edit-proposal-${template.id}`}
                        >
                          <Edit className="mr-1 h-3 w-3" />
                          Edit
                        </Button>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleCloneProposalTemplate(template.id)}
                        disabled={cloneProposalMutation.isPending}
                        data-testid={`button-clone-proposal-${template.id}`}
                      >
                        <Copy className="mr-1 h-3 w-3" />
                        Clone
                      </Button>
                      {!template.isSystemTemplate && !template.isDefault && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleSetDefaultProposalTemplate(template.id)}
                          disabled={setDefaultProposalMutation.isPending}
                          data-testid={`button-set-default-proposal-${template.id}`}
                        >
                          <Star className="mr-1 h-3 w-3" />
                          Set Default
                        </Button>
                      )}
                      {!template.isSystemTemplate && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleDeleteProposalTemplate(template.id)}
                          disabled={deleteProposalMutation.isPending}
                          data-testid={`button-delete-proposal-${template.id}`}
                        >
                          <Trash2 className="mr-1 h-3 w-3" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!proposalTemplatesLoading && proposalTemplates.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">No proposal templates found</h3>
              <p className="text-gray-500 mb-6">
                Create your first proposal template to get started
              </p>
              <Button onClick={handleCreateProposalTemplate}>
                <Plus className="h-4 w-4 mr-2" />
                Create Proposal Template
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Proposal Template Editor Dialog */}
      <Dialog open={showProposalEditor} onOpenChange={setShowProposalEditor}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? `Edit Template: ${editingTemplate.name}` : "Create New Proposal Template"}
            </DialogTitle>
          </DialogHeader>

          <Form {...proposalForm}>
            <form onSubmit={proposalForm.handleSubmit(onProposalSubmit)} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Template Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={proposalForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Template Name</FormLabel>
                        <FormControl>
                          <Input placeholder="My Template" {...field} data-testid="input-template-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={proposalForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Brief description of when to use this template" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-template-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={proposalForm.control}
                    name="companyTagline"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Tagline</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder='e.g., "Building a Better Way to Build"' 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-company-tagline"
                          />
                        </FormControl>
                        <FormDescription>
                          Appears in the proposal header below your company info
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Tabs defaultValue="header" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="header">Header</TabsTrigger>
                  <TabsTrigger value="content">Content</TabsTrigger>
                  <TabsTrigger value="logistics">Logistics</TabsTrigger>
                  <TabsTrigger value="terms">Terms</TabsTrigger>
                </TabsList>

                <TabsContent value="header" className="space-y-4 mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Proposal Header</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={proposalForm.control}
                        name="defaultProposalTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Default Proposal Title</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder='e.g., "COMMERCIAL ROOFING PARTNERSHIP PROPOSAL"' 
                                {...field} 
                                value={field.value || ""}
                                data-testid="input-proposal-title"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultExecutiveSummary"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Executive Summary Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="We are pleased to submit this proposal..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="content" className="space-y-4 mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Proposal Content</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={proposalForm.control}
                        name="defaultScopeTemplate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>I. Project Scope and Location Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="This proposal outlines the comprehensive plan..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultExistingConditions"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>II. Evaluation of Existing Conditions Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="Our thorough inspection reveals..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultProposedSolution"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>III. Proposed Solution and Approach Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="Our solution focuses on the strategic approach..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultValueProposition"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>IV. Partnership and Strategic Value Proposition Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="By entrusting our company with this project..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="logistics" className="space-y-4 mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Project Logistics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={proposalForm.control}
                        name="defaultLogistics"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>V. Project Logistics and Requirements Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="General requirements and site resources..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultTimeline"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>VI. Project Timeline and Completion Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="Project duration and schedule..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="terms" className="space-y-4 mt-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Warranty & Terms</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField
                        control={proposalForm.control}
                        name="defaultServiceAgreement"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>VIII. Roofing Service Agreement: Terms and Conditions Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="Service agreement terms, product description, warranty details, application guidelines, payment terms, liability, termination, governing law..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultWarranty"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>IX. Product and Workmanship Warranty Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="Warranty coverage and terms..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={proposalForm.control}
                        name="defaultTerms"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Terms & Conditions Template</FormLabel>
                            <FormControl>
                              <RichTextEditor
                                value={field.value || ""}
                                onChange={field.onChange}
                                placeholder="Payment terms, conditions, and legal information..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowProposalEditor(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={saveProposalMutation.isPending}
                  data-testid="button-save-template"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {saveProposalMutation.isPending ? "Saving..." : "Save Template"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmId !== null} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Proposal Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this proposal template? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmId && deleteProposalMutation.mutate(deleteConfirmId)}
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
