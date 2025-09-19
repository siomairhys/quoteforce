import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Users, Calculator, Zap, CheckCircle, ArrowRight, Play, Star, BarChart3, Clock, Shield } from "lucide-react";
import { Link } from "wouter";

export default function LandingPage() {

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-6 py-4">
          <nav className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <FileText className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold text-gray-900">QuoteBuilder</span>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-600 hover:text-gray-900 font-medium">Products</a>
              <a href="#about" className="text-gray-600 hover:text-gray-900 font-medium">Solutions</a>
              <a href="#pricing" className="text-gray-600 hover:text-gray-900 font-medium">Pricing</a>
              <a href="#contact" className="text-gray-600 hover:text-gray-900 font-medium">Resources</a>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/login">
                <Button variant="ghost" className="text-gray-600 hover:text-gray-900" data-testid="button-sign-in">
                  Sign In
                </Button>
              </Link>
              <Link href="/login">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white px-6" data-testid="button-get-started">
                  Try for free
                </Button>
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* Announcement Bar */}
      <div className="bg-blue-600 text-white py-3 text-center">
        <p className="text-sm font-medium">
          ✨ New: AI-Powered Quote Generation - Create quotes 10x faster
          <a href="#demo" className="ml-2 underline hover:no-underline">Watch demo</a>
        </p>
      </div>

      {/* Hero Section */}
      <section className="bg-white py-20 px-6">
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                The complete quote management platform
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Create, manage, and send professional quotes faster than ever. From construction to creative services, QuoteBuilder helps thousands of businesses close more deals.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <Link href="/login">
                  <Button 
                    size="lg" 
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 text-lg font-semibold rounded-lg"
                    data-testid="button-start-free-trial"
                  >
                    Try for free
                  </Button>
                </Link>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-4 text-lg font-semibold rounded-lg"
                  data-testid="button-watch-demo"
                >
                  <Play className="mr-2 h-5 w-5" />
                  Watch demo
                </Button>
              </div>
              <p className="text-sm text-gray-500">
                No credit card required • Free 14-day trial • Setup in minutes
              </p>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl p-8 shadow-2xl">
                <div className="bg-white rounded-xl p-6 shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">Quote #Q-2024-001</h3>
                    <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">Approved</span>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium">$15,250.00</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax (12%)</span>
                      <span className="font-medium">$1,830.00</span>
                    </div>
                    <div className="border-t pt-3 flex justify-between">
                      <span className="font-semibold text-gray-900">Total</span>
                      <span className="font-bold text-blue-600 text-lg">$17,080.00</span>
                    </div>
                  </div>
                </div>
                <div className="absolute -top-4 -right-4 bg-yellow-400 rounded-full p-3 shadow-lg">
                  <CheckCircle className="h-6 w-6 text-yellow-800" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-16 px-6 bg-gray-50">
        <div className="container mx-auto text-center">
          <p className="text-sm font-medium text-gray-600 mb-8">Trusted by 50,000+ businesses worldwide</p>
          <div className="flex flex-wrap justify-center items-center gap-8 opacity-60">
            <div className="flex items-center space-x-2 text-2xl font-bold text-gray-700">
              <div className="w-8 h-8 bg-red-600 rounded"></div>
              <span>BuildCorp</span>
            </div>
            <div className="flex items-center space-x-2 text-2xl font-bold text-gray-700">
              <div className="w-8 h-8 bg-green-600 rounded"></div>
              <span>EventPro</span>
            </div>
            <div className="flex items-center space-x-2 text-2xl font-bold text-gray-700">
              <div className="w-8 h-8 bg-purple-600 rounded"></div>
              <span>TechCraft</span>
            </div>
            <div className="flex items-center space-x-2 text-2xl font-bold text-gray-700">
              <div className="w-8 h-8 bg-blue-600 rounded"></div>
              <span>ManufacturePlus</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section className="py-20 px-6 bg-white" id="features">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Everything you need to quote professionally</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From quote creation to client management, we've got every step of your quoting process covered
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Calculator className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Smart Calculations</h3>
              <p className="text-gray-600">
                Automatic tax calculations, discounts, and totals. No more manual math errors.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Users className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Client Management</h3>
              <p className="text-gray-600">
                Store client details, track quote history, and manage relationships in one place.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Zap className="h-8 w-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Instant Delivery</h3>
              <p className="text-gray-600">
                Send professional quotes via email or secure links. Get notified when viewed.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                <BarChart3 className="h-8 w-8 text-orange-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Analytics & Reports</h3>
              <p className="text-gray-600">
                Track quote performance, win rates, and business insights with detailed analytics.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Showcase */}
      <section className="py-20 px-6 bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="container mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Create quotes in minutes, not hours
              </h2>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="text-white font-bold text-sm">1</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Choose your template</h3>
                    <p className="text-gray-600">Start with industry-specific templates or create custom layouts</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="text-white font-bold text-sm">2</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Add line items</h3>
                    <p className="text-gray-600">Drag and drop items, set quantities, and watch totals calculate automatically</p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="text-white font-bold text-sm">3</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Send and track</h3>
                    <p className="text-gray-600">Deliver professional quotes instantly and track client interactions</p>
                  </div>
                </div>
              </div>
              <div className="mt-8">
                <Button 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-lg font-semibold"
                  data-testid="button-start-creating"
                >
                  Start creating quotes
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-2xl p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">New Quote</h3>
                  <div className="flex space-x-2">
                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="h-4 bg-gray-300 rounded w-2/3 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
                    <div className="h-4 bg-blue-300 rounded w-4/5 mb-2"></div>
                    <div className="h-3 bg-blue-200 rounded w-2/3"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industry Solutions */}
      <section className="py-20 px-6 bg-white" id="solutions">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Built for every industry</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Whether you're in construction, events, manufacturing, or creative services, we have the tools you need
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🏗️</span>
                </div>
                <CardTitle className="text-xl text-gray-900">Construction</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Material costs, labor estimates, project timelines. Everything contractors need for accurate bids.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🎉</span>
                </div>
                <CardTitle className="text-xl text-gray-900">Events</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Venue costs, catering, entertainment. Plan and price events with precision and style.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">⚙️</span>
                </div>
                <CardTitle className="text-xl text-gray-900">Manufacturing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Component costs, production time, tooling. Quote complex manufacturing projects easily.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🎨</span>
                </div>
                <CardTitle className="text-xl text-gray-900">Creative Services</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Design work, creative concepts, project phases. Price creative projects professionally.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🔧</span>
                </div>
                <CardTitle className="text-xl text-gray-900">Professional Services</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Consulting hours, expertise rates, project scopes. Quote professional services confidently.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">📦</span>
                </div>
                <CardTitle className="text-xl text-gray-900">Product Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Product catalogs, bulk pricing, shipping costs. Create comprehensive sales quotes.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="container mx-auto text-center">
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-center mb-6">
              <div className="flex space-x-1">
                {[1,2,3,4,5].map((star) => (
                  <Star key={star} className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
            </div>
            <blockquote className="text-2xl font-medium text-gray-900 mb-8">
              "QuoteBuilder transformed our proposal process. We've cut our quote creation time by 75% and increased our win rate by 40%. It's been a game-changer for our business."
            </blockquote>
            <div className="flex items-center justify-center space-x-4">
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">JS</span>
              </div>
              <div className="text-left">
                <p className="font-semibold text-gray-900">Sarah Johnson</p>
                <p className="text-gray-600">CEO, BuildRight Construction</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-6 bg-blue-600 text-white" id="cta">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to close more deals?</h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Join 50,000+ businesses using QuoteBuilder to create professional quotes and win more work
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <Button 
                size="lg" 
                className="bg-white text-blue-600 hover:bg-gray-50 px-8 py-4 text-lg font-semibold"
                data-testid="button-get-started-final"
              >
                Try QuoteBuilder free
              </Button>
            </Link>
            <Button 
              size="lg" 
              variant="outline"
              className="border-white text-white hover:bg-white/10 px-8 py-4 text-lg font-semibold"
              data-testid="button-contact-sales"
            >
              Talk to sales
            </Button>
          </div>
          <p className="text-sm opacity-75 mt-6">
            Free 14-day trial • No credit card required • Cancel anytime
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 bg-gray-900 text-gray-300">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <FileText className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">QuoteBuilder</span>
              </div>
              <p className="text-sm">
                The complete quote management platform for modern businesses
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-4">Product</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><a href="#integrations" className="hover:text-white">Integrations</a></li>
                <li><a href="#api" className="hover:text-white">API</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-4">Resources</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#help" className="hover:text-white">Help Center</a></li>
                <li><a href="#guides" className="hover:text-white">Guides</a></li>
                <li><a href="#blog" className="hover:text-white">Blog</a></li>
                <li><a href="#webinars" className="hover:text-white">Webinars</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold text-white mb-4">Company</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#about" className="hover:text-white">About</a></li>
                <li><a href="#careers" className="hover:text-white">Careers</a></li>
                <li><a href="#contact" className="hover:text-white">Contact</a></li>
                <li><a href="#privacy" className="hover:text-white">Privacy</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm">
              © 2024 QuoteBuilder. All rights reserved.
            </p>
            <div className="flex space-x-6 text-sm mt-4 md:mt-0">
              <a href="#terms" className="hover:text-white">Terms</a>
              <a href="#privacy" className="hover:text-white">Privacy</a>
              <a href="#security" className="hover:text-white">Security</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}