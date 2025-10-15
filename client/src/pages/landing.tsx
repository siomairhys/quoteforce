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

      {/* Hero Section - Scoro-inspired clean design */}
      <section className="bg-gradient-to-b from-muted/30 to-white py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight tracking-tight">
              Professional quote management
              <span className="text-primary"> made simple</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-10 leading-relaxed">
              Create, manage, and track quotes with ease. QuoteForce helps businesses streamline 
              their quoting process and close deals faster.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
              <Link href="/login">
                <Button 
                  size="lg" 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 font-medium"
                  data-testid="button-start-free-trial"
                >
                  Start Free Trial
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-border hover:bg-muted/50 px-8 font-medium"
                data-testid="button-watch-demo"
              >
                Watch Demo
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              No credit card required • 30-day free trial • Cancel anytime
            </p>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-6 bg-white border-y border-border">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-foreground mb-2">10K+</div>
              <div className="text-sm text-muted-foreground">Active Users</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-foreground mb-2">50K+</div>
              <div className="text-sm text-muted-foreground">Quotes Created</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-foreground mb-2">95%</div>
              <div className="text-sm text-muted-foreground">Customer Satisfaction</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-foreground mb-2">24/7</div>
              <div className="text-sm text-muted-foreground">Support Available</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section - Scoro style */}
      <section className="py-20 px-6 bg-muted/20" id="features">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">Everything you need to manage quotes</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powerful features designed to help you create professional quotes and close more deals
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="bg-white border-border hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Calculator className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Smart Quote Builder</h3>
                <p className="text-sm text-muted-foreground">
                  Create professional quotes in minutes with intelligent templates and automatic calculations.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Client Management</h3>
                <p className="text-sm text-muted-foreground">
                  Keep track of all your clients and their quotes in one centralized location.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Analytics & Reports</h3>
                <p className="text-sm text-muted-foreground">
                  Get insights into your quote performance with detailed analytics and reporting.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Clock className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Time Saving</h3>
                <p className="text-sm text-muted-foreground">
                  Reduce quote creation time by up to 80% with automation and templates.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Secure & Reliable</h3>
                <p className="text-sm text-muted-foreground">
                  Your data is encrypted and backed up automatically with enterprise-grade security.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white border-border hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <Globe className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">API Integration</h3>
                <p className="text-sm text-muted-foreground">
                  Connect with your CRM and other tools through our powerful API integration.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 bg-white" id="pricing">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">Simple, transparent pricing</h2>
            <p className="text-lg text-muted-foreground">
              Choose the plan that's right for your business
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <Card className="bg-white border border-border shadow-sm flex flex-col h-full">
            <CardContent className="p-6 flex flex-col flex-1">
              <h3 className="text-lg font-semibold text-foreground mb-2">Starter</h3>
              <div className="mb-4">
                <span className="text-3xl font-bold text-foreground">$29</span>
                <span className="text-muted-foreground">/month</span>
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
          <Card className="bg-primary text-primary-foreground border-primary shadow-lg scale-105 flex flex-col h-full">
            <CardContent className="p-6 flex flex-col flex-1">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold">Professional</h3>
                <span className="text-xs bg-primary-foreground text-primary px-2 py-1 rounded-full font-medium">Popular</span>
              </div>
              <div className="mb-4">
                <span className="text-3xl font-bold">$79</span>
                <span className="opacity-90">/month</span>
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
          <Card className="bg-white border border-border shadow-sm flex flex-col h-full">
            <CardContent className="p-6 flex flex-col flex-1">
              <h3 className="text-lg font-semibold text-foreground mb-2">Enterprise</h3>
              <div className="mb-4">
                <span className="text-3xl font-bold text-foreground">Custom</span>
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
      <section className="py-20 px-6 bg-muted/20" id="about">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">About QuoteForce</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              We're on a mission to simplify quote management for businesses worldwide
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h3 className="text-2xl font-bold text-foreground mb-4">Our Story</h3>
              <p className="text-muted-foreground mb-4 leading-relaxed">
                QuoteForce was founded with a simple goal: to make professional quote creation accessible to businesses of all sizes. We understand the challenges of managing quotes, tracking clients, and closing deals efficiently.
              </p>
              <p className="text-muted-foreground mb-4 leading-relaxed">
                Our platform combines powerful features with an intuitive interface, helping you create stunning quotes in minutes, not hours.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Today, we serve thousands of businesses worldwide, helping them streamline their quoting process and grow their revenue.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <Card className="bg-white border-border">
                <CardContent className="p-6">
                  <div className="text-3xl font-bold text-primary mb-2">10K+</div>
                  <div className="text-sm text-muted-foreground">Happy Customers</div>
                </CardContent>
              </Card>
              <Card className="bg-white border-border">
                <CardContent className="p-6">
                  <div className="text-3xl font-bold text-primary mb-2">50K+</div>
                  <div className="text-sm text-muted-foreground">Quotes Created</div>
                </CardContent>
              </Card>
              <Card className="bg-white border-border">
                <CardContent className="p-6">
                  <div className="text-3xl font-bold text-primary mb-2">95%</div>
                  <div className="text-sm text-muted-foreground">Satisfaction Rate</div>
                </CardContent>
              </Card>
              <Card className="bg-white border-border">
                <CardContent className="p-6">
                  <div className="text-3xl font-bold text-primary mb-2">24/7</div>
                  <div className="text-sm text-muted-foreground">Support</div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section - Scoro style */}
      <section className="py-20 px-6 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-lg mb-8 opacity-90">
            Join thousands of businesses using QuoteForce to streamline their quoting process
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <Button 
                size="lg" 
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 px-8 font-medium"
                data-testid="button-get-started-final"
              >
                Start Free Trial
              </Button>
            </Link>
            <Button 
              size="lg" 
              variant="outline"
              className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary px-8 font-medium"
              data-testid="button-contact-sales"
            >
              Contact Sales
            </Button>
          </div>
        </div>
      </section>

      {/* Footer - Clean Scoro style */}
      <footer className="py-16 px-6 bg-muted/20 border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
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