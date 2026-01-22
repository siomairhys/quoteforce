import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  FileText,
  Users,
  Calculator,
  Zap,
  ArrowRight,
  BarChart3,
  Shield,
  Cloud,
  Building,
  Check,
  TrendingUp,
  Clock,
  Globe,
  Lock,
  Eye,
  EyeOff
} from "lucide-react";
import { Link } from "wouter";
import { WelcomePopup } from "@/components/landing/welcome-popup";
import { ChatbotWidget } from "@/components/landing/chatbot-widget";

export default function LandingPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("login"); // "login" or "register"
  const [showPassword, setShowPassword] = useState(false);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  // Show welcome popup on first visit (once per session)
  useEffect(() => {
    const hasSeenWelcome = sessionStorage.getItem("quoteforce_welcome_seen");
    if (!hasSeenWelcome) {
      const timer = setTimeout(() => setShowWelcomePopup(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleCloseWelcomePopup = () => {
    setShowWelcomePopup(false);
    sessionStorage.setItem("quoteforce_welcome_seen", "true");
  };

  const handleGetStarted = () => {
    handleCloseWelcomePopup();
    setIsModalOpen(true);
  };

  const loginMutation = useMutation({
    mutationFn: async (variables: { email: string; password: string }) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: variables.email, // Backend uses username field
          password: variables.password,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Login failed" }));
        throw new Error(errorData.message || "Login failed");
      }

      return response.json();
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Login Successful",
        description: "Welcome back!",
      });
      setIsModalOpen(false);

      // Navigate based on user role
      if (data.user?.role === 'admin') {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Login Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (variables: { email: string; password: string }) => {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: variables.email.split('@')[0], // Use email prefix as username
          email: variables.email,
          password: variables.password,
        }),
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Registration failed" }));
        throw new Error(errorData.message || "Registration failed");
      }

      return response.json();
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Registration Successful",
        description: "Welcome to QuoteForce!",
      });
      setIsModalOpen(false);

      // Navigate based on user role
      if (data.user?.role === 'admin') {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Registration Failed",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    },
  });

  const handleLoginSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    loginMutation.mutate({ email, password });
  };

  const handleRegisterSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    registerMutation.mutate({ email, password });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Clean Scoro-inspired Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/">
                <button className="flex items-center space-x-2 bg-transparent border-0 cursor-pointer" data-testid="link-logo">
                  <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                    <FileText className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span className="text-lg font-semibold text-foreground">QuoteForce</span>
                </button>
              </Link>
            </div>
            <nav className="hidden md:flex items-center space-x-10">
              <a href="#features" className="text-base text-muted-foreground hover:text-foreground font-medium transition-colors" data-testid="link-features">Features</a>
              <a href="#pricing" className="text-base text-muted-foreground hover:text-foreground font-medium transition-colors" data-testid="link-pricing">Pricing</a>
              <a href="#about" className="text-base text-muted-foreground hover:text-foreground font-medium transition-colors" data-testid="link-about">About</a>
            </nav>
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground hover:bg-muted"
                data-testid="button-sign-in"
                onClick={() => setIsModalOpen(true)}
              >
                Sign In
              </Button>
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
                data-testid="button-get-started"
                onClick={() => setIsModalOpen(true)}
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section - Premium minimalist design */}
      <section className="relative py-28 lg:py-40 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/30 via-background/50 to-background"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(239,84%,67%,0.08),transparent_50%)]"></div>
        <div className="max-w-6xl mx-auto relative">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8 backdrop-blur-sm border border-primary/20">
              ✨ Trusted by 10,000+ businesses worldwide
            </div>
            <h1 className="text-5xl lg:text-7xl xl:text-8xl font-bold text-foreground mb-8 leading-[1.05] tracking-tight">
              Professional quotes,
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">beautifully simple</span>
            </h1>
            <p className="text-xl lg:text-2xl text-muted-foreground mb-12 leading-relaxed font-light max-w-3xl mx-auto">
              Create stunning, accurate quotes in minutes. From construction to creative services—streamline your workflow across any industry.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-10">
              <Button
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-12 h-14 text-lg font-medium rounded-full transition-all hover:scale-105 shadow-lg shadow-primary/25"
                data-testid="button-start-free-trial"
                onClick={() => setIsModalOpen(true)}
              >
                Get Started Free
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-border/50 hover:border-border text-foreground hover:bg-muted/50 px-12 h-14 text-lg font-medium rounded-full transition-all"
                data-testid="button-watch-demo"
              >
                View Demo →
              </Button>
            </div>
            <p className="text-xs text-muted-foreground/60 tracking-widest uppercase font-medium">
              No credit card required • Free forever plan
            </p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 px-6 bg-gradient-to-b from-background to-muted/20">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-16">
            <div className="text-center space-y-3 p-6 rounded-2xl hover:bg-white/50 transition-all duration-300">
              <div className="text-5xl lg:text-6xl font-bold bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent">10K+</div>
              <div className="text-sm font-medium text-muted-foreground tracking-wide uppercase">Active Users</div>
            </div>
            <div className="text-center space-y-3 p-6 rounded-2xl hover:bg-white/50 transition-all duration-300">
              <div className="text-5xl lg:text-6xl font-bold bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent">50K+</div>
              <div className="text-sm font-medium text-muted-foreground tracking-wide uppercase">Quotes Created</div>
            </div>
            <div className="text-center space-y-3 p-6 rounded-2xl hover:bg-white/50 transition-all duration-300">
              <div className="text-5xl lg:text-6xl font-bold bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent">95%</div>
              <div className="text-sm font-medium text-muted-foreground tracking-wide uppercase">Satisfaction Rate</div>
            </div>
            <div className="text-center space-y-3 p-6 rounded-2xl hover:bg-white/50 transition-all duration-300">
              <div className="text-5xl lg:text-6xl font-bold bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent">24/7</div>
              <div className="text-sm font-medium text-muted-foreground tracking-wide uppercase">Support</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 px-6 bg-background" id="features">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-24">
            <h2 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-foreground mb-6 tracking-tight">Everything you need</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto font-light">
              Powerful features designed to streamline your quoting process
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="bg-white border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <Calculator className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Smart Quote Builder</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Create professional quotes in minutes with intelligent templates and automatic calculations.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <Users className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Client Management</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Keep track of all your clients and their quotes in one centralized location.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <BarChart3 className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Analytics & Reports</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Get insights into your quote performance with detailed analytics and reporting.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <Clock className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Time Saving</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Reduce quote creation time by up to 80% with automation and templates.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <Shield className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Secure & Reliable</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your data is encrypted and backed up automatically with enterprise-grade security.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-500 group">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <Globe className="h-7 w-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">API Integration</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Connect with your CRM and other tools through our powerful API integration.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-28 px-6 bg-muted/10" id="pricing">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6 tracking-tight">Simple pricing</h2>
            <p className="text-lg text-muted-foreground/80 font-light">
              Choose the plan that fits your needs
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="bg-white border border-border/50 hover:border-border transition-all duration-300 flex flex-col h-full">
            <CardContent className="p-8 flex flex-col flex-1">
              <h3 className="text-xl font-semibold text-foreground mb-4">Free</h3>
              <div className="mb-6">
                <span className="text-5xl font-light text-foreground">$0</span>
                <span className="text-muted-foreground/70 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>10 quotes per month</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Basic quote management</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Client management</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Email support</span>
                </li>
              </ul>
                <Button variant="outline" className="w-full border-border text-foreground hover:bg-muted" onClick={() => setIsModalOpen(true)}>
                  Get Started Free
                </Button>
            </CardContent>
          </Card>

          {/* Premium - Popular */}
          <Card className="bg-foreground text-background border-foreground shadow-xl scale-105 flex flex-col h-full relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-background text-foreground text-xs px-3 py-1 rounded-bl-lg font-medium tracking-wide">POPULAR</div>
            <CardContent className="p-8 flex flex-col flex-1">
              <h3 className="text-xl font-semibold mb-4">Premium</h3>
              <div className="mb-6">
                <span className="text-5xl font-light">$29</span>
                <span className="opacity-70 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">Unlimited quotes</span>
                </li>
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">API access</span>
                </li>
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">Priority support</span>
                </li>
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">Advanced features</span>
                </li>
              </ul>
                <Button variant="secondary" className="w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90" onClick={() => setIsModalOpen(true)}>
                  Get Started
                </Button>
            </CardContent>
          </Card>

          {/* VIP */}
          <Card className="bg-white border border-border/50 hover:border-border transition-all duration-300 flex flex-col h-full">
            <CardContent className="p-8 flex flex-col flex-1">
              <h3 className="text-xl font-semibold text-foreground mb-4">VIP</h3>
              <div className="mb-6">
                <span className="text-5xl font-light text-foreground">$99</span>
                <span className="text-muted-foreground/70 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Everything in Premium</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Custom templates</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Dedicated account manager</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>White-label options</span>
                </li>
              </ul>
                <Button variant="outline" className="w-full border-border text-foreground hover:bg-muted" onClick={() => setIsModalOpen(true)}>
                  Get Started
                </Button>
            </CardContent>
          </Card>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-28 px-6" id="about">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6 tracking-tight">About QuoteForce</h2>
            <p className="text-lg text-muted-foreground/80 max-w-2xl mx-auto font-light">
              Simplifying quote management for businesses worldwide
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <h3 className="text-3xl font-bold text-foreground">Our Story</h3>
              <p className="text-muted-foreground/80 leading-relaxed font-light text-lg">
                Our platform makes requesting and sending accurate, professional quotes effortless across industries: from construction and manufacturing to events and creative services.
              </p>
              <p className="text-muted-foreground/80 leading-relaxed font-light text-lg">
                Clients can submit requirements, get itemized estimates instantly, and businesses can manage and deliver quotes seamlessly. Fast, clear, and adaptable, it's a smarter way to handle costing for any sector.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <Card className="bg-white border-border/50 hover:border-border transition-all duration-300">
                <CardContent className="p-6">
                  <div className="text-4xl font-light text-foreground mb-2">10K+</div>
                  <div className="text-sm text-muted-foreground/70">Happy Customers</div>
                </CardContent>
              </Card>
              <Card className="bg-white border-border/50 hover:border-border transition-all duration-300">
                <CardContent className="p-6">
                  <div className="text-4xl font-light text-foreground mb-2">50K+</div>
                  <div className="text-sm text-muted-foreground/70">Quotes Created</div>
                </CardContent>
              </Card>
              <Card className="bg-white border-border/50 hover:border-border transition-all duration-300">
                <CardContent className="p-6">
                  <div className="text-4xl font-light text-foreground mb-2">95%</div>
                  <div className="text-sm text-muted-foreground/70">Satisfaction Rate</div>
                </CardContent>
              </Card>
              <Card className="bg-white border-border/50 hover:border-border transition-all duration-300">
                <CardContent className="p-6">
                  <div className="text-4xl font-light text-foreground mb-2">24/7</div>
                  <div className="text-sm text-muted-foreground/70">Support</div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-primary/80"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,rgba(255,255,255,0.1),transparent_60%)]"></div>
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <h2 className="text-4xl lg:text-6xl font-bold mb-6 tracking-tight text-white">Ready to get started?</h2>
          <p className="text-xl mb-14 text-white/90 font-light max-w-2xl mx-auto">
            Join thousands of businesses streamlining their quoting process
          </p>
          <div className="flex flex-col sm:flex-row gap-5 justify-center">
            <Button
              size="lg"
              className="bg-white text-primary hover:bg-white/90 hover:text-primary/90 px-12 h-14 rounded-full text-lg font-medium shadow-2xl shadow-black/20"
              data-testid="button-get-started-final"
              onClick={() => setIsModalOpen(true)}
            >
              Start Free Trial
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-2 border-white/80 bg-white/10 text-white hover:bg-white/20 hover:border-white px-12 h-14 rounded-full text-lg font-medium backdrop-blur-sm"
              data-testid="button-contact-sales"
            >
              Contact Sales →
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 border-t border-border/50">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <FileText className="h-4 w-4 text-primary-foreground" />
                </div>
                <span className="text-lg font-semibold text-foreground">QuoteForce</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Professional quote management made simple for modern businesses.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-foreground mb-4 text-sm">Product</h3>
              <ul className="space-y-3 text-sm">
                <li><Link href="/quotes" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-quotes">Quotes</Link></li>
                <li><Link href="/clients" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-clients">Clients</Link></li>
                <li><Link href="/reports" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-reports">Reports</Link></li>
                <li><Link href="/templates" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-templates">Templates</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-foreground mb-4 text-sm">Resources</h3>
              <ul className="space-y-3 text-sm">
                <li><span className="text-muted-foreground">Documentation</span></li>
                <li><span className="text-muted-foreground">API Reference</span></li>
                <li><span className="text-muted-foreground">Help Center</span></li>
                <li><span className="text-muted-foreground">Community</span></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-foreground mb-4 text-sm">Company</h3>
              <ul className="space-y-3 text-sm">
                <li><span className="text-muted-foreground">About</span></li>
                <li><span className="text-muted-foreground">Careers</span></li>
                <li><span className="text-muted-foreground">Contact</span></li>
                <li><span className="text-muted-foreground">Privacy</span></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center text-sm">
            <p className="text-muted-foreground">
              © 2025 QuoteForce. All rights reserved.
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0 text-muted-foreground">
              <span>Terms</span>
              <span>Privacy</span>
              <span>Cookies</span>
            </div>
          </div>
        </div>
      </footer>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[440px] p-0 overflow-hidden border-0 shadow-2xl">
          <div className="relative">
            {/* Enhanced Header with Gradient */}
            <div className="relative px-8 pt-10 pb-6 text-center border-b border-border/30 bg-gradient-to-br from-primary/5 via-background to-background">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,hsl(271,76%,53%,0.08),transparent_50%)]"></div>
              <div className="relative w-14 h-14 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary/20">
                <FileText className="h-7 w-7 text-white" />
              </div>
              <h2 className="relative text-2xl font-semibold text-foreground mb-1.5 tracking-tight">Welcome back</h2>
              <p className="relative text-sm text-muted-foreground/80 font-light">Sign in to continue to QuoteForce</p>
            </div>

            {/* Form Section */}
            <div className="px-8 py-6 bg-gradient-to-b from-background to-muted/10">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 bg-gradient-to-br from-muted/60 to-muted/40 p-1 h-11 border border-border/30">
                  <TabsTrigger value="login" className="data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-md data-[state=active]:shadow-primary/5 text-sm font-medium transition-all">
                    Sign In
                  </TabsTrigger>
                  <TabsTrigger value="register" className="data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-md data-[state=active]:shadow-primary/5 text-sm font-medium transition-all">
                    Register
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="space-y-5">
                  <form onSubmit={handleLoginSubmit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-sm font-medium text-foreground">
                        Email
                      </Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        className="h-12 border-border/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gradient-to-br from-background to-muted/20"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-sm font-medium text-foreground">
                        Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="h-12 pr-11 border-border/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gradient-to-br from-background to-muted/20" 
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm pt-1">
                      <label className="flex items-center space-x-2 cursor-pointer group">
                        <input type="checkbox" className="rounded border-border/60 text-foreground focus:ring-foreground focus:ring-offset-0" />
                        <span className="text-muted-foreground group-hover:text-foreground transition-colors">Remember me</span>
                      </label>
                      <a href="#" className="text-foreground hover:text-foreground/80 font-medium transition-colors" onClick={(e) => e.preventDefault()}>
                        Forgot password?
                      </a>
                    </div>

                    {/* Enhanced Security Indicator */}
                    <div className="flex items-center gap-2 px-3 py-2.5 bg-gradient-to-r from-primary/5 to-primary/10 border border-primary/20 rounded-lg">
                      <Shield className="h-3.5 w-3.5 text-primary" />
                      <span className="text-xs text-primary/80 font-medium">
                        Secure encrypted connection
                      </span>
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary/80 text-white font-medium rounded-lg transition-all shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30"
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                          Signing in...
                        </span>
                      ) : (
                        "Sign In"
                      )}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="register" className="space-y-5">
                  <form onSubmit={handleRegisterSubmit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="register-email" className="text-sm font-medium text-foreground">
                        Email
                      </Label>
                      <Input
                        id="register-email"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        className="h-12 border-border/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gradient-to-br from-background to-muted/20"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-password" className="text-sm font-medium text-foreground">
                        Password
                      </Label>
                      <div className="relative">
                        <Input
                          id="register-password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="h-12 pr-11 border-border/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all bg-gradient-to-br from-background to-muted/20"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {/* Enhanced Password Strength */}
                      <div className="space-y-1.5 pt-1">
                        <div className="flex gap-1.5">
                          <div className="h-1 flex-1 bg-muted rounded-full overflow-hidden">
                            <div className="h-full w-1/3 bg-gradient-to-r from-primary/60 to-primary rounded-full"></div>
                          </div>
                          <div className="h-1 flex-1 bg-muted rounded-full"></div>
                          <div className="h-1 flex-1 bg-muted rounded-full"></div>
                        </div>
                        <p className="text-xs text-muted-foreground/80 font-light">
                          Minimum 8 characters required
                        </p>
                      </div>
                    </div>

                    {/* Enhanced Requirements */}
                    <div className="space-y-2 px-3 py-2.5 bg-gradient-to-br from-muted/40 to-muted/20 border border-border/30 rounded-lg">
                      <ul className="text-xs text-muted-foreground space-y-1.5 font-light">
                        <li className="flex items-center gap-2">
                          <Check className="h-3 w-3 text-primary" />
                          At least 8 characters
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="h-1 w-1 rounded-full bg-primary/40" />
                          One uppercase letter
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="h-1 w-1 rounded-full bg-primary/40" />
                          One number
                        </li>
                      </ul>
                    </div>

                    <div className="flex items-start space-x-2.5 pt-1">
                      <input
                        type="checkbox"
                        id="terms"
                        className="mt-0.5 rounded border-border/60 text-foreground focus:ring-foreground focus:ring-offset-0"
                        required
                      />
                      <label htmlFor="terms" className="text-xs text-muted-foreground font-light leading-relaxed">
                        I agree to the <a href="#" className="text-foreground hover:text-foreground/80 font-medium transition-colors" onClick={(e) => e.preventDefault()}>Terms</a> and <a href="#" className="text-foreground hover:text-foreground/80 font-medium transition-colors" onClick={(e) => e.preventDefault()}>Privacy Policy</a>
                      </label>
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-12 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary/80 text-white font-medium rounded-lg transition-all shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30"
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                          Creating account...
                        </span>
                      ) : (
                        "Create Account"
                      )}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

              {/* Enhanced Trust Footer */}
              <div className="mt-6 pt-5 border-t border-border/20 bg-gradient-to-t from-muted/5 to-transparent">
                <div className="flex items-center justify-center gap-5 text-xs text-muted-foreground/80">
                  <div className="flex items-center gap-1.5">
                    <Shield className="h-3 w-3 text-primary/70" />
                    <span className="font-light">SSL Encrypted</span>
                  </div>
                  <div className="h-1 w-1 rounded-full bg-primary/30" />
                  <div className="flex items-center gap-1.5">
                    <Lock className="h-3 w-3 text-primary/70" />
                    <span className="font-light">GDPR Compliant</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Welcome Popup */}
      {showWelcomePopup && (
        <WelcomePopup
          onClose={handleCloseWelcomePopup}
          onGetStarted={handleGetStarted}
        />
      )}

      {/* AI Chatbot Widget */}
      <ChatbotWidget />
    </div>
  );
}