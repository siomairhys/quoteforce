import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Settings, FileText, Zap, Users } from "lucide-react";
import ResponsiveLayout from "@/components/layout/responsive-layout";

export default function TemplatesPage() {
  return (
    <ResponsiveLayout>
      {/* Hero Section */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl lg:text-6xl" data-testid="page-title">
              Quote Templates
            </h1>
            <p className="mt-6 text-xl text-gray-600 max-w-3xl mx-auto" data-testid="page-description">
              Create and manage reusable quote templates for different industries and project types
            </p>
          </div>
        </div>
      </section>

      {/* Coming Soon Section */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Settings className="text-green-600 h-8 w-8" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Templates Coming Soon</h2>
              <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                Streamline your quoting process with reusable templates designed for different industries 
                and project types, saving you time and ensuring consistency.
              </p>
              
              {/* Feature Preview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 mb-8">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-lg border border-green-200">
                  <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Zap className="text-white h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Quick Start Templates</h3>
                  <p className="text-gray-600">Pre-built templates for common project types and industries</p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
                  <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <FileText className="text-white h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Custom Templates</h3>
                  <p className="text-gray-600">Create personalized templates with your branding and terms</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-6 rounded-lg border border-purple-200">
                  <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Users className="text-white h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Team Sharing</h3>
                  <p className="text-gray-600">Share templates across your team for consistent quotes</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                <Link href="/quotes/new">
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg">
                    <Plus className="mr-2 h-5 w-5" />
                    Create Quote
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="outline" className="border-gray-300 text-gray-700 hover:bg-gray-50 px-8 py-3 text-lg">
                    <Settings className="mr-2 h-5 w-5" />
                    View Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}