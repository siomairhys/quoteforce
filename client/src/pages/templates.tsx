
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
    id: "construction-commercial",
    name: "Commercial Construction",
    industry: "Construction",
    description: "Large-scale commercial building projects with structural steel, HVAC, and electrical systems",
    icon: Building,
    color: "bg-orange-100 text-orange-700 border-orange-200",
    laborRate: "65",
    materialMarkup: "18",
    taxRate: "8.5",
    terms: "Payment terms: 20% down, 30% at foundation completion, 30% at rough-in, 20% upon final completion. Performance bond required. All work subject to inspection and approval.",
    lineItems: [
      {
        description: "Structural Steel Framework",
        details: "Steel beams, columns, and structural support",
        category: "Materials",
        quantity: "50",
        unitPrice: "3500",
        unit: "tons"
      },
      {
        description: "Concrete Slab & Foundation",
        details: "Commercial-grade foundation and flooring",
        category: "Materials",
        quantity: "200",
        unitPrice: "180",
        unit: "cubic yards"
      },
      {
        description: "HVAC System Installation",
        details: "Commercial heating, ventilation, and AC system",
        category: "Labor",
        quantity: "120",
        unitPrice: "85",
        unit: "hours"
      },
      {
        description: "Electrical Distribution System",
        details: "Main panel, wiring, and distribution",
        category: "Labor",
        quantity: "160",
        unitPrice: "90",
        unit: "hours"
      },
      {
        description: "Interior Finishing",
        details: "Drywall, flooring, paint, and trim",
        category: "Labor",
        quantity: "200",
        unitPrice: "45",
        unit: "hours"
      }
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
    terms: "Payment terms: 40% deposit, 30% at material delivery, 30% upon completion. Includes 90-day warranty on plants. Weather-dependent scheduling.",
    lineItems: [
      {
        description: "Landscape Design & Planning",
        details: "Site analysis, design concept, and planting plan",
        category: "Consulting",
        quantity: "8",
        unitPrice: "75",
        unit: "hours"
      },
      {
        description: "Soil Preparation & Grading",
        details: "Topsoil, grading, and drainage setup",
        category: "Labor",
        quantity: "16",
        unitPrice: "40",
        unit: "hours"
      },
      {
        description: "Plant Materials",
        details: "Trees, shrubs, flowers, and ground cover",
        category: "Materials",
        quantity: "1",
        unitPrice: "2500",
        unit: "package"
      },
      {
        description: "Hardscaping & Pathways",
        details: "Pavers, walkways, and retaining walls",
        category: "Materials",
        quantity: "300",
        unitPrice: "12",
        unit: "square feet"
      },
      {
        description: "Irrigation System Installation",
        details: "Sprinkler system with timer and zones",
        category: "Labor",
        quantity: "12",
        unitPrice: "55",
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
    terms: "Payment terms: 50% upfront, 25% at mid-campaign, 25% upon completion. Includes monthly analytics reports. Minimum 3-month commitment recommended for best results.",
    lineItems: [
      {
        description: "Marketing Strategy Development",
        details: "Market analysis, target audience research, campaign planning",
        category: "Strategy",
        quantity: "20",
        unitPrice: "90",
        unit: "hours"
      },
      {
        description: "SEO Optimization",
        details: "Keyword research, on-page optimization, link building",
        category: "Marketing",
        quantity: "30",
        unitPrice: "75",
        unit: "hours"
      },
      {
        description: "Social Media Management",
        details: "Content creation, posting schedule, community engagement",
        category: "Marketing",
        quantity: "40",
        unitPrice: "65",
        unit: "hours"
      },
      {
        description: "Content Creation",
        details: "Blog posts, graphics, videos, and infographics",
        category: "Content",
        quantity: "25",
        unitPrice: "80",
        unit: "hours"
      },
      {
        description: "Ad Campaign Management",
        details: "Google Ads and social media advertising setup and monitoring",
        category: "Marketing",
        quantity: "15",
        unitPrice: "85",
        unit: "hours"
      }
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
    terms: "Payment terms: 40% down, 30% at equipment installation, 30% upon completion and testing. Includes 6-month support contract. Extended warranties available.",
    lineItems: [
      {
        description: "Network Assessment & Planning",
        details: "Site survey, infrastructure planning, security analysis",
        category: "Consulting",
        quantity: "16",
        unitPrice: "110",
        unit: "hours"
      },
      {
        description: "Server Hardware & Licensing",
        details: "Server equipment, operating systems, and software licenses",
        category: "Equipment",
        quantity: "1",
        unitPrice: "8500",
        unit: "package"
      },
      {
        description: "Network Equipment",
        details: "Routers, switches, access points, and cabling",
        category: "Equipment",
        quantity: "1",
        unitPrice: "3200",
        unit: "package"
      },
      {
        description: "Installation & Configuration",
        details: "Hardware setup, network configuration, and system integration",
        category: "Labor",
        quantity: "40",
        unitPrice: "95",
        unit: "hours"
      },
      {
        description: "Security Implementation",
        details: "Firewall setup, VPN configuration, security policies",
        category: "Labor",
        quantity: "20",
        unitPrice: "105",
        unit: "hours"
      },
      {
        description: "Training & Documentation",
        details: "Staff training and comprehensive system documentation",
        category: "Training",
        quantity: "12",
        unitPrice: "85",
        unit: "hours"
      }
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
    terms: "Payment terms: 25% deposit at booking, 50% one week before event, 25% day of event. Final headcount required 48 hours prior. Cancellations within 7 days subject to 50% fee.",
    lineItems: [
      {
        description: "Menu Planning & Consultation",
        details: "Custom menu design, dietary accommodations, tastings",
        category: "Consulting",
        quantity: "4",
        unitPrice: "75",
        unit: "hours"
      },
      {
        description: "Food & Beverage",
        details: "Appetizers, entrees, desserts, and beverages for 100 guests",
        category: "Materials",
        quantity: "100",
        unitPrice: "45",
        unit: "person"
      },
      {
        description: "Service Staff",
        details: "Servers, bartenders, and event coordinators",
        category: "Labor",
        quantity: "24",
        unitPrice: "35",
        unit: "hours"
      },
      {
        description: "Equipment Rental",
        details: "Tables, chairs, linens, serving equipment",
        category: "Equipment",
        quantity: "1",
        unitPrice: "850",
        unit: "package"
      },
      {
        description: "Setup & Cleanup",
        details: "Event setup, breakdown, and venue cleanup",
        category: "Labor",
        quantity: "8",
        unitPrice: "30",
        unit: "hours"
      }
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
    terms: "Payment terms: 30% non-refundable deposit at booking, 40% two weeks before event, 30% upon delivery. Includes 8 hours coverage and all edited digital files. Print rights included.",
    lineItems: [
      {
        description: "Engagement Photo Session",
        details: "1-hour session at location of choice with 25 edited images",
        category: "Photography",
        quantity: "1",
        unitPrice: "400",
        unit: "session"
      },
      {
        description: "Wedding Day Coverage",
        details: "8 hours of professional photography coverage",
        category: "Photography",
        quantity: "8",
        unitPrice: "200",
        unit: "hours"
      },
      {
        description: "Second Photographer",
        details: "Additional photographer for comprehensive coverage",
        category: "Photography",
        quantity: "8",
        unitPrice: "100",
        unit: "hours"
      },
      {
        description: "Photo Editing & Retouching",
        details: "Professional editing of 400+ images",
        category: "Post-Production",
        quantity: "20",
        unitPrice: "75",
        unit: "hours"
      },
      {
        description: "Digital Album & USB",
        details: "Custom designed online gallery and USB with all images",
        category: "Deliverables",
        quantity: "1",
        unitPrice: "350",
        unit: "package"
      }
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
    terms: "Payment terms: Monthly recurring billing. 30-day notice for cancellation. Includes all cleaning supplies and equipment. Service frequency: 3x per week.",
    lineItems: [
      {
        description: "Office Space Cleaning",
        details: "Vacuum, dust, empty trash, sanitize surfaces (5,000 sq ft)",
        category: "Labor",
        quantity: "12",
        unitPrice: "30",
        unit: "hours/week"
      },
      {
        description: "Restroom Sanitation",
        details: "Deep cleaning and sanitization of all restrooms",
        category: "Labor",
        quantity: "3",
        unitPrice: "35",
        unit: "hours/week"
      },
      {
        description: "Floor Care",
        details: "Mopping, buffing, and floor maintenance",
        category: "Labor",
        quantity: "4",
        unitPrice: "28",
        unit: "hours/week"
      },
      {
        description: "Cleaning Supplies",
        details: "Eco-friendly cleaning products and materials",
        category: "Materials",
        quantity: "1",
        unitPrice: "150",
        unit: "month"
      },
      {
        description: "Window Cleaning",
        details: "Interior and exterior window cleaning (monthly)",
        category: "Labor",
        quantity: "6",
        unitPrice: "32",
        unit: "hours/month"
      }
    ]
  },
  {
    id: "app-mobile-development",
    name: "Mobile App Development",
    industry: "Web Development",
    description: "Native iOS and Android mobile application development from concept to launch",
    icon: Code,
    color: "bg-blue-100 text-blue-700 border-blue-200",
    laborRate: "110",
    materialMarkup: "10",
    taxRate: "0",
    terms: "Payment terms: 30% at project start, 40% at beta release, 30% upon final delivery. Includes 3 months post-launch support. App store submission assistance included.",
    lineItems: [
      {
        description: "Requirements & Planning",
        details: "Feature definition, wireframes, technical architecture",
        category: "Planning",
        quantity: "40",
        unitPrice: "100",
        unit: "hours"
      },
      {
        description: "UI/UX Design",
        details: "App interface design for iOS and Android",
        category: "Design",
        quantity: "60",
        unitPrice: "95",
        unit: "hours"
      },
      {
        description: "iOS Development",
        details: "Native iOS app development in Swift",
        category: "Development",
        quantity: "120",
        unitPrice: "115",
        unit: "hours"
      },
      {
        description: "Android Development",
        details: "Native Android app development in Kotlin",
        category: "Development",
        quantity: "120",
        unitPrice: "115",
        unit: "hours"
      },
      {
        description: "Backend API Development",
        details: "RESTful API, database design, server setup",
        category: "Development",
        quantity: "80",
        unitPrice: "110",
        unit: "hours"
      },
      {
        description: "Testing & QA",
        details: "Comprehensive testing on multiple devices and OS versions",
        category: "QA",
        quantity: "40",
        unitPrice: "85",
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
