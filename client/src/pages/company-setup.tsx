import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { FileText, Building2, Upload, X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertCompanySchema } from "@shared/schema";
import { z } from "zod";

const companyFormSchema = insertCompanySchema.extend({
  userId: z.string().optional(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  logo: z.string().optional().nullable()
});

type CompanyFormData = z.infer<typeof companyFormSchema>;

export default function CompanySetupPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: companyData, isLoading } = useQuery({
    queryKey: ["/api/company"],
  });

  const company = (companyData as any)?.company;

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      logo: "",
    },
  });

  useEffect(() => {
    if (company) {
      form.reset({
        name: company.name || "",
        email: company.email || "",
        phone: company.phone || "",
        address: company.address || "",
        logo: company.logo || "",
      });
    }
  }, [company, form]);

  const createCompanyMutation = useMutation({
    mutationFn: async (data: CompanyFormData) => {
      const response = await apiRequest("POST", "/api/company", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Company profile created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      // Invalidate quotes since they include company data
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating company profile", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const updateCompanyMutation = useMutation({
    mutationFn: async (data: CompanyFormData) => {
      const response = await apiRequest("PUT", `/api/company/${company.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Company profile updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/company"] });
      // Invalidate quotes since they include company data (logo, address, etc.)
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating company profile", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (data: CompanyFormData) => {
    if (company) {
      updateCompanyMutation.mutate(data);
    } else {
      createCompanyMutation.mutate(data);
    }
  };

  const isSubmitting = createCompanyMutation.isPending || updateCompanyMutation.isPending;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <div className="text-center">
          <div className="text-lg font-medium">Loading...</div>
          <div className="text-sm text-muted-foreground">Checking your company profile...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Building2 className="text-primary-foreground h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold" data-testid="page-title">
            {company ? "Update Company Profile" : "Set Up Your Company"}
          </h1>
          <p className="text-sm text-muted-foreground" data-testid="page-description">
            {company 
              ? "Update your company information for professional quotes" 
              : "Enter your company details to create professional quotes"
            }
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              Company Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter your company name" 
                          {...field} 
                          data-testid="input-company-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="logo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Logo</FormLabel>
                      <FormControl>
                        <div className="space-y-3">
                          {field.value && (
                            <div className="relative inline-block">
                              <img 
                                src={field.value} 
                                alt="Company Logo" 
                                className="max-w-[200px] max-h-[100px] object-contain border border-gray-200 rounded p-2"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600 p-0"
                                onClick={() => {
                                  form.setValue('logo', '');
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                          {!field.value && (
                            <label className="cursor-pointer flex items-center gap-2 px-4 py-2 border border-input rounded-md hover:bg-accent hover:text-accent-foreground transition-colors">
                              <Upload className="h-4 w-4" />
                              <span>Upload Company Logo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      form.setValue('logo', reader.result as string);
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="company@example.com" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-company-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="(555) 123-4567" 
                            {...field}
                            value={field.value || ""}
                            data-testid="input-company-phone"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Address</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="123 Business St&#10;City, State 12345" 
                          {...field}
                          value={field.value || ""}
                          rows={3}
                          data-testid="textarea-company-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-between pt-4">
                  {company && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/")}
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className={company ? "" : "ml-auto"}
                    data-testid="button-save-company"
                  >
                    {isSubmitting 
                      ? "Saving..." 
                      : company 
                        ? "Update Company" 
                        : "Save & Continue"
                    }
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}