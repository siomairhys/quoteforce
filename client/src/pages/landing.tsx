import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Users, Calculator, Zap, CheckCircle, ArrowRight, Play, Star, BarChart3, Shield, Cloud, Cog, Building } from "lucide-react";
import { Link } from "wouter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Modern Salesforce-inspired Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900">QuoteForce</span>
              </div>
            </div>
            <nav className="hidden md:flex items-center space-x-8">
              <a href="#products" className="text-gray-700 hover:text-blue-600 font-medium">Products</a>
              <a href="#solutions" className="text-gray-700 hover:text-blue-600 font-medium">Solutions</a>
              <a href="#pricing" className="text-gray-700 hover:text-blue-600 font-medium">Pricing</a>
              <a href="#resources" className="text-gray-700 hover:text-blue-600 font-medium">Resources</a>
            </nav>
            <div className="flex items-center space-x-4">
              <Link href="/login">
                <Button variant="ghost" className="text-gray-700 hover:text-blue-600" data-testid="button-sign-in">
                  Sign In
                </Button>
              </Link>
              <Link href="/login">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium" data-testid="button-get-started">
                  Try for free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Announcement Bar */}
      <div className="bg-blue-600 text-white py-3 text-center">
        <p className="text-sm font-medium">
          🚀 New: AI-Powered Quote Generation - Create quotes 10x faster
          <a href="#demo" className="ml-2 underline hover:no-underline font-medium">Watch demo</a>
        </p>
      </div>

      {/* Hero Section - Salesforce-inspired */}
      <section className="bg-gradient-to-br from-blue-50 to-indigo-50 py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Close deals faster with
              <span className="text-blue-600"> AI-powered quotes</span>
            </h1>
            <p className="text-xl lg:text-2xl text-gray-600 mb-10 max-w-4xl mx-auto leading-relaxed">
              The complete quote management platform that helps businesses create professional quotes, 
              manage clients, and win more deals with intelligent automation.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <Link href="/login">
                <Button 
                  size="lg" 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 text-lg font-semibold rounded-md shadow-lg"
                  data-testid="button-start-free-trial"
                >
                  Try for free
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-gray-300 text-gray-700 hover:bg-white px-10 py-4 text-lg font-semibold rounded-md shadow-lg bg-white"
                data-testid="button-watch-demo"
              >
                <Play className="mr-2 h-5 w-5" />
                Watch demo
              </Button>
            </div>
            <p className="text-sm text-gray-500">
              No credit card required • Free 30-day trial • Setup in minutes
            </p>
          </div>
        </div>
      </section>

      {/* Trust Indicators - Salesforce style */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-sm font-medium text-gray-500 mb-8">Trusted by industry leaders worldwide</p>
          <div className="flex flex-wrap justify-center items-center gap-12 opacity-70">
            <div className="flex items-center space-x-3 text-2xl font-bold text-gray-600">
              <Building className="h-8 w-8 text-blue-600" />
              <span>BuildCorp</span>
            </div>
            <div className="flex items-center space-x-3 text-2xl font-bold text-gray-600">
              <Zap className="h-8 w-8 text-purple-600" />
              <span>TechFlow</span>
            </div>
            <div className="flex items-center space-x-3 text-2xl font-bold text-gray-600">
              <Shield className="h-8 w-8 text-green-600" />
              <span>SecurePay</span>
            </div>
            <div className="flex items-center space-x-3 text-2xl font-bold text-gray-600">
              <Cloud className="h-8 w-8 text-orange-600" />
              <span>CloudTech</span>
            </div>
          </div>
        </div>
      </section>

      {/* Products Section - Salesforce style */}
      <section className="py-20 px-4 bg-gray-50" id="products">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Powerful products for every business</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Build stronger customer relationships with our complete suite of quote management tools
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-6">
                  <Calculator className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Quote Builder</h3>
                <p className="text-gray-600 mb-6">
                  Create professional quotes with intelligent automation, smart calculations, and customizable templates.
                </p>
                <Link href="#quote-builder">
                  <Button variant="ghost" className="text-blue-600 hover:text-blue-700 p-0">
                    Learn more <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-6">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Client Hub</h3>
                <p className="text-gray-600 mb-6">
                  Manage client relationships, track communication history, and store important contact details in one place.
                </p>
                <Link href="#client-hub">
                  <Button variant="ghost" className="text-blue-600 hover:text-blue-700 p-0">
                    Learn more <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-8">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-6">
                  <BarChart3 className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Analytics Cloud</h3>
                <p className="text-gray-600 mb-6">
                  Get powerful insights into your quote performance, win rates, and business metrics with real-time dashboards.
                </p>
                <Link href="#analytics">
                  <Button variant="ghost" className="text-blue-600 hover:text-blue-700 p-0">
                    Learn more <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Call to Action - Salesforce style */}
      <section className="py-20 px-4 bg-blue-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to transform your business?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of businesses using QuoteForce to create professional quotes, 
            manage clients, and close more deals with AI-powered automation.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <Button 
                size="lg" 
                className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 text-lg font-semibold"
                data-testid="button-get-started-final"
              >
                Try for free
              </Button>
            </Link>
            <Button 
              size="lg" 
              variant="outline"
              className="border-white text-white hover:bg-white/10 px-8 py-4 text-lg font-semibold"
              data-testid="button-contact-sales"
            >
              Contact sales
            </Button>
          </div>
          <p className="text-sm opacity-75 mt-6">
            No credit card required • Free 30-day trial • Setup in minutes
          </p>
        </div>
      </section>


      {/* Modern Footer - Salesforce style */}
      <footer className="py-16 px-4 bg-gray-900 text-gray-300">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-1">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">QuoteForce</span>
              </div>
              <p className="text-sm leading-6">
                The complete quote management platform that helps businesses create professional quotes, 
                manage clients, and close more deals.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-6">Products</h3>
              <ul className="space-y-3 text-sm">
                <li><a href="#quote-builder" className="hover:text-white transition-colors">Quote Builder</a></li>
                <li><a href="#client-hub" className="hover:text-white transition-colors">Client Hub</a></li>
                <li><a href="#analytics" className="hover:text-white transition-colors">Analytics Cloud</a></li>
                <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-6">Resources</h3>
              <ul className="space-y-3 text-sm">
                <li><a href="#help" className="hover:text-white transition-colors">Help Center</a></li>
                <li><a href="#guides" className="hover:text-white transition-colors">Guides</a></li>
                <li><a href="#blog" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#api" className="hover:text-white transition-colors">Developer API</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-6">Company</h3>
              <ul className="space-y-3 text-sm">
                <li><a href="#about" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#careers" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#contact" className="hover:text-white transition-colors">Contact</a></li>
                <li><a href="#security" className="hover:text-white transition-colors">Security</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-400">
              © 2024 QuoteForce. All rights reserved.
            </p>
            <div className="flex space-x-8 text-sm mt-4 md:mt-0">
              <a href="#terms" className="hover:text-white transition-colors">Terms of Service</a>
              <a href="#privacy" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#cookies" className="hover:text-white transition-colors">Cookie Policy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}