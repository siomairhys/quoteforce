
import { useState } from "react";
import { Plus, Copy, Edit, Trash2, FileText, Building, Wrench, Code, Palette, Calculator, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ResponsiveLayout from "@/components/layout/responsive-layout";
import { useToast } from "@/hooks/use-toast";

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
    terms: "Payment terms: 30% down payment, 40% at rough-in completion, 30% upon final completion. All materials included unless specified. Change orders require written approval and may affect timeline and cost.",
    lineItems: [
      {
        description: "Site Preparation & Excavation",
        details: "Site clearing, excavation, and grading",
        category: "Labor",
        quantity: "1",
        unitPrice: "2500",
        unit: "project"
      },
      {
        description: "Foundation & Concrete Work",
        details: "Concrete foundation, footings, and slab",
        category: "Materials",
        quantity: "40",
        unitPrice: "150",
        unit: "cubic yards"
      },
      {
        description: "Framing & Structural Work",
        details: "Wood framing, trusses, and structural elements",
        category: "Labor",
        quantity: "80",
        unitPrice: "55",
        unit: "hours"
      },
      {
        description: "Roofing Installation",
        details: "Roofing materials and installation",
        category: "Materials",
        quantity: "25",
        unitPrice: "12",
        unit: "square feet"
      },
      {
        description: "Electrical Rough-In",
        details: "Electrical wiring and outlets installation",
        category: "Labor",
        quantity: "40",
        unitPrice: "75",
        unit: "hours"
      }
    ]
  },
  {
    id: "web-development-ecommerce",
    name: "E-Commerce Website Development",
    industry: "Web Development",
    description: "Complete e-commerce website with payment integration, product management, and responsive design",
    icon: Code,
    color: "bg-blue-100 text-blue-700 border-blue-200",
    laborRate: "85",
    materialMarkup: "15",
    taxRate: "0",
    terms: "Payment terms: 50% upfront, 25% at milestone completion, 25% upon delivery. Includes 3 months of support and maintenance. Additional revisions beyond scope will be billed separately.",
    lineItems: [
      {
        description: "UI/UX Design & Wireframing",
        details: "User interface design, wireframes, and prototypes",
        category: "Design",
        quantity: "40",
        unitPrice: "75",
        unit: "hours"
      },
      {
        description: "Frontend Development",
        details: "React/Next.js frontend with responsive design",
        category: "Development",
        quantity: "80",
        unitPrice: "85",
        unit: "hours"
      },
      {
        description: "Backend Development",
        details: "API development, database design, and server setup",
        category: "Development",
        quantity: "60",
        unitPrice: "90",
        unit: "hours"
      },
      {
        description: "Payment Gateway Integration",
        details: "Stripe/PayPal integration and checkout process",
        category: "Development",
        quantity: "20",
        unitPrice: "95",
        unit: "hours"
      },
      {
        description: "Testing & Deployment",
        details: "Quality assurance, testing, and production deployment",
        category: "Development",
        quantity: "24",
        unitPrice: "80",
        unit: "hours"
      }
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
    terms: "Payment terms: 50% upfront, 50% upon final delivery. Includes 3 rounds of revisions. Additional revisions $75/hour. Client owns all rights upon final payment.",
    lineItems: [
      {
        description: "Brand Discovery & Research",
        details: "Market research, competitor analysis, and brand positioning",
        category: "Consulting",
        quantity: "16",
        unitPrice: "70",
        unit: "hours"
      },
      {
        description: "Logo Design & Concepts",
        details: "Multiple logo concepts and refinements",
        category: "Design",
        quantity: "24",
        unitPrice: "75",
        unit: "hours"
      },
      {
        description: "Brand Guidelines Document",
        details: "Typography, colors, usage guidelines, and brand standards",
        category: "Design",
        quantity: "12",
        unitPrice: "70",
        unit: "hours"
      },
      {
        description: "Business Card & Stationery Design",
        details: "Business cards, letterhead, and envelope design",
        category: "Design",
        quantity: "8",
        unitPrice: "65",
        unit: "hours"
      },
      {
        description: "Digital Assets Package",
        details: "Social media templates, email signatures, and web assets",
        category: "Design",
        quantity: "16",
        unitPrice: "68",
        unit: "hours"
      }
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
    terms: "Payment terms: 30% upfront, 35% at mid-project milestone, 35% upon completion. Includes weekly progress reports and strategy documentation. Additional meetings beyond scope billed at hourly rate.",
    lineItems: [
      {
        description: "Business Analysis & Assessment",
        details: "Current state analysis, SWOT analysis, and performance review",
        category: "Analysis",
        quantity: "20",
        unitPrice: "150",
        unit: "hours"
      },
      {
        description: "Market Research & Competitive Analysis",
        details: "Industry analysis, competitor research, and market positioning",
        category: "Research",
        quantity: "16",
        unitPrice: "140",
        unit: "hours"
      },
      {
        description: "Strategy Development",
        details: "Strategic planning, goal setting, and roadmap creation",
        category: "Strategy",
        quantity: "24",
        unitPrice: "160",
        unit: "hours"
      },
      {
        description: "Implementation Planning",
        details: "Action plans, timelines, and resource allocation",
        category: "Planning",
        quantity: "12",
        unitPrice: "150",
        unit: "hours"
      },
      {
        description: "Presentation & Documentation",
        details: "Final presentation and comprehensive strategy document",
        category: "Documentation",
        quantity: "8",
        unitPrice: "130",
        unit: "hours"
      }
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
    terms: "Payment terms: 25% deposit required, balance due upon completion. Includes basic insurance coverage. Additional insurance available. Cancellation requires 48-hour notice.",
    lineItems: [
      {
        description: "Packing Services",
        details: "Professional packing of household items with quality materials",
        category: "Labor",
        quantity: "8",
        unitPrice: "40",
        unit: "hours"
      },
      {
        description: "Packing Materials",
        details: "Boxes, tape, bubble wrap, and protective materials",
        category: "Materials",
        quantity: "1",
        unitPrice: "150",
        unit: "package"
      },
      {
        description: "Loading & Transportation",
        details: "Loading, transportation, and unloading services",
        category: "Transportation",
        quantity: "6",
        unitPrice: "120",
        unit: "hours"
      },
      {
        description: "Furniture Disassembly/Assembly",
        details: "Disassembly at origin and reassembly at destination",
        category: "Labor",
        quantity: "4",
        unitPrice: "50",
        unit: "hours"
      },
      {
        description: "Unpacking Services",
        details: "Unpacking and basic placement of items",
        category: "Labor",
        quantity: "6",
        unitPrice: "35",
        unit: "hours"
      }
    ]
  },
  {
    id: "maintenance-hvac",
    name: "HVAC System Installation & Maintenance",
    industry: "General Services",
    description: "Complete HVAC system installation, maintenance, and repair services",
    icon: Wrench,
    color: "bg-gray-100 text-gray-700 border-gray-200",
    laborRate: "65",
    materialMarkup: "25",
    taxRate: "7",
    terms: "Payment terms: 30% down payment, 70% upon completion. Includes 2-year warranty on parts and 1-year on labor. Emergency service calls additional. Maintenance contracts available.",
    lineItems: [
      {
        description: "System Design & Assessment",
        details: "Load calculation, ductwork design, and system sizing",
        category: "Consulting",
        quantity: "4",
        unitPrice: "85",
        unit: "hours"
      },
      {
        description: "HVAC Unit Supply",
        details: "High-efficiency heating and cooling unit",
        category: "Equipment",
        quantity: "1",
        unitPrice: "4500",
        unit: "unit"
      },
      {
        description: "Installation & Setup",
        details: "Professional installation, connection, and system setup",
        category: "Labor",
        quantity: "16",
        unitPrice: "65",
        unit: "hours"
      },
      {
        description: "Ductwork Modification",
        details: "Ductwork installation and modifications as needed",
        category: "Labor",
        quantity: "12",
        unitPrice: "60",
        unit: "hours"
      },
      {
        description: "System Testing & Commissioning",
        details: "Performance testing, calibration, and client training",
        category: "Labor",
        quantity: "4",
        unitPrice: "75",
        unit: "hours"
      }
    ]
  }
];

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<QuoteTemplate[]>(predefinedTemplates);
  const [selectedTemplate, setSelectedTemplate] = useState<QuoteTemplate | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedIndustry, setSelectedIndustry] = useState<string>("all");
  const { toast } = useToast();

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

  const industries = ["all", ...Array.from(new Set(templates.map(t => t.industry)))];

  const filteredTemplates = selectedIndustry === "all" 
    ? templates 
    : templates.filter(t => t.industry === selectedIndustry);

  const handleUseTemplate = (template: QuoteTemplate) => {
    // Store template data in localStorage for the quote form to pick up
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
    
    // Redirect to quote creation page
    setTimeout(() => {
      window.location.href = '/quotes/new';
    }, 1000);
  };

  const handleCreateTemplate = () => {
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

    setTemplates([...templates, template]);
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
    toast({ title: "Template created successfully" });
  };

  const handleDeleteTemplate = (templateId: string) => {
    setTemplates(templates.filter(t => t.id !== templateId));
    toast({ title: "Template deleted successfully" });
  };

  const handleDuplicateTemplate = (template: QuoteTemplate) => {
    const duplicated: QuoteTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (Copy)`
    };
    setTemplates([...templates, duplicated]);
    toast({ title: "Template duplicated successfully" });
  };

  return (
    <ResponsiveLayout>
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="px-6 py-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="mb-6 lg:mb-0">
                <h1 className="text-3xl lg:text-4xl font-bold mb-2" data-testid="page-title">
                  Quote Templates
                </h1>
                <p className="text-blue-100 text-lg" data-testid="page-description">
                  Professional templates for different industries and project types
                </p>
              </div>
              <div className="flex gap-3">
                <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 font-semibold" data-testid="button-new-template">
                      <Plus className="mr-2 h-5 w-5" />
                      Create Template
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create New Template</DialogTitle>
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
                        <Button onClick={handleCreateTemplate}>
                          Create Template
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Content */}
      <div className="flex-1 overflow-auto p-4 md:p-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {/* Industry Filter */}
          <div className="mb-6">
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
          </div>

          {/* Templates Grid */}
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
                        onClick={() => handleUseTemplate(template)}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Use Template
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDuplicateTemplate(template)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      {!predefinedTemplates.find(pt => pt.id === template.id) && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleDeleteTemplate(template.id)}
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
        </div>
      </div>
    </ResponsiveLayout>
  );
}
