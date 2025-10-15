import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  Globe
} from "lucide-react";
import { Link } from "wouter";

export default function LandingPage() {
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
            <nav className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors" data-testid="link-features">Features</a>
              <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors" data-testid="link-pricing">Pricing</a>
              <a href="#about" className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors" data-testid="link-about">About</a>
            </nav>
            <div className="flex items-center space-x-3">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" data-testid="button-sign-in">
                  Sign In
                </Button>
              </Link>
              <Link href="/login">
                <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground" data-testid="button-get-started">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section - Premium minimalist design */}
      <section className="relative py-24 lg:py-32 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/20 via-background to-background"></div>
        <div className="max-w-6xl mx-auto relative">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-5xl lg:text-7xl font-bold text-foreground mb-8 leading-[1.1] tracking-tight">
              Professional quotes,
              <br />
              <span className="text-primary">beautifully simple</span>
            </h1>
            <p className="text-lg lg:text-xl text-muted-foreground mb-12 leading-relaxed font-light max-w-2xl mx-auto">
              Create stunning, accurate quotes in minutes. From construction to creative services—streamline your workflow across any industry.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Link href="/login">
                <Button 
                  size="lg" 
                  className="bg-foreground hover:bg-foreground/90 text-background px-10 h-12 text-base font-normal rounded-full transition-all hover:scale-105"
                  data-testid="button-start-free-trial"
                >
                  Get Started Free
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="ghost" 
                className="text-muted-foreground hover:text-foreground px-10 h-12 text-base font-normal hover:bg-transparent"
                data-testid="button-watch-demo"
              >
                View Demo →
              </Button>
            </div>
            <p className="text-xs text-muted-foreground/70 tracking-wide">
              NO CREDIT CARD REQUIRED
            </p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-6 border-y border-border/50">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-center">
            <div className="space-y-2">
              <div className="text-5xl font-light text-foreground">10K+</div>
              <div className="text-sm text-muted-foreground/80 tracking-wide">Active Users</div>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-light text-foreground">50K+</div>
              <div className="text-sm text-muted-foreground/80 tracking-wide">Quotes Created</div>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-light text-foreground">95%</div>
              <div className="text-sm text-muted-foreground/80 tracking-wide">Satisfaction Rate</div>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-light text-foreground">24/7</div>
              <div className="text-sm text-muted-foreground/80 tracking-wide">Support</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-28 px-6" id="features">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6 tracking-tight">Everything you need</h2>
            <p className="text-lg text-muted-foreground/80 max-w-2xl mx-auto font-light">
              Powerful features designed to streamline your quoting process
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="bg-white border-border/50 hover:border-border transition-all duration-300 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-foreground/10 transition-colors">
                  <Calculator className="h-6 w-6 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Smart Quote Builder</h3>
                <p className="text-sm text-muted-foreground/80 leading-relaxed">
                  Create professional quotes in minutes with intelligent templates and automatic calculations.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-border transition-all duration-300 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-foreground/10 transition-colors">
                  <Users className="h-6 w-6 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Client Management</h3>
                <p className="text-sm text-muted-foreground/80 leading-relaxed">
                  Keep track of all your clients and their quotes in one centralized location.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-border transition-all duration-300 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-foreground/10 transition-colors">
                  <BarChart3 className="h-6 w-6 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Analytics & Reports</h3>
                <p className="text-sm text-muted-foreground/80 leading-relaxed">
                  Get insights into your quote performance with detailed analytics and reporting.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-border transition-all duration-300 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-foreground/10 transition-colors">
                  <Clock className="h-6 w-6 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Time Saving</h3>
                <p className="text-sm text-muted-foreground/80 leading-relaxed">
                  Reduce quote creation time by up to 80% with automation and templates.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-border transition-all duration-300 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-foreground/10 transition-colors">
                  <Shield className="h-6 w-6 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">Secure & Reliable</h3>
                <p className="text-sm text-muted-foreground/80 leading-relaxed">
                  Your data is encrypted and backed up automatically with enterprise-grade security.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border/50 hover:border-border transition-all duration-300 group">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-foreground/5 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-foreground/10 transition-colors">
                  <Globe className="h-6 w-6 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">API Integration</h3>
                <p className="text-sm text-muted-foreground/80 leading-relaxed">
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
              <h3 className="text-xl font-semibold text-foreground mb-4">Starter</h3>
              <div className="mb-6">
                <span className="text-5xl font-light text-foreground">$29</span>
                <span className="text-muted-foreground/70 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Up to 50 quotes/month</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Basic analytics</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Email support</span>
                </li>
              </ul>
              <Link href="/auth?register=true">
                <Button variant="outline" className="w-full border-border text-foreground hover:bg-muted">
                  Get Started
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Professional - Popular */}
          <Card className="bg-foreground text-background border-foreground shadow-xl scale-105 flex flex-col h-full relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-background text-foreground text-xs px-3 py-1 rounded-bl-lg font-medium tracking-wide">POPULAR</div>
            <CardContent className="p-8 flex flex-col flex-1">
              <h3 className="text-xl font-semibold mb-4">Professional</h3>
              <div className="mb-6">
                <span className="text-5xl font-light">$79</span>
                <span className="opacity-70 text-sm">/month</span>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">Unlimited quotes</span>
                </li>
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">Advanced analytics</span>
                </li>
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">Priority support</span>
                </li>
                <li className="flex items-start text-sm">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="opacity-90">API access</span>
                </li>
              </ul>
              <Link href="/auth?register=true">
                <Button variant="secondary" className="w-full bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                  Get Started
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Enterprise */}
          <Card className="bg-white border border-border/50 hover:border-border transition-all duration-300 flex flex-col h-full">
            <CardContent className="p-8 flex flex-col flex-1">
              <h3 className="text-xl font-semibold text-foreground mb-4">Enterprise</h3>
              <div className="mb-6">
                <span className="text-5xl font-light text-foreground">Custom</span>
              </div>
              <ul className="space-y-3 mb-6 flex-1">
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Everything in Professional</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Custom integrations</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>Dedicated support</span>
                </li>
                <li className="flex items-start text-sm text-foreground">
                  <Check className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0 text-primary" />
                  <span>SLA guarantee</span>
                </li>
              </ul>
              <Link href="/auth?register=true">
                <Button variant="outline" className="w-full border-border text-foreground hover:bg-muted">
                  Contact Sales
                </Button>
              </Link>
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
      <section className="py-28 px-6 bg-foreground text-background">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6 tracking-tight">Ready to get started?</h2>
          <p className="text-lg mb-12 opacity-80 font-light">
            Join thousands of businesses streamlining their quoting process
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <Button 
                size="lg" 
                className="bg-background text-foreground hover:bg-background/90 px-10 h-12 rounded-full font-normal"
                data-testid="button-get-started-final"
              >
                Start Free Trial
              </Button>
            </Link>
            <Button 
              size="lg" 
              variant="ghost"
              className="text-background hover:text-background/90 hover:bg-transparent px-10 h-12 font-normal"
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
    </div>
  );
}