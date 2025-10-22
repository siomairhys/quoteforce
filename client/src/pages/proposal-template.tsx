import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { FileText, Save, Building2 } from "lucide-react";
import { insertProposalTemplateSchema, updateProposalTemplateSchema } from "@shared/schema";
import { z } from "zod";

const proposalTemplateFormSchema = updateProposalTemplateSchema.extend({
  name: z.string().min(1, "Template name is required"),
});

type ProposalTemplateForm = z.infer<typeof proposalTemplateFormSchema>;

export default function ProposalTemplatePage() {
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);

  const { data: templateData, isLoading } = useQuery({
    queryKey: ["/api/proposal-templates/default"],
  });

  const template = (templateData as any)?.template;

  const form = useForm<ProposalTemplateForm>({
    resolver: zodResolver(proposalTemplateFormSchema),
    defaultValues: {
      name: "Default Template",
      companyTagline: "",
      defaultProposalTitle: "",
      defaultExecutiveSummary: "",
      defaultScopeTemplate: "",
      defaultValueProposition: "",
      defaultLogistics: "",
      defaultTimeline: "",
      defaultWarranty: "",
      defaultTerms: "",
    },
  });

  useEffect(() => {
    if (template) {
      form.reset(template);
      setIsCreating(false);
    } else {
      setIsCreating(true);
    }
  }, [template, form]);

  const saveMutation = useMutation({
    mutationFn: async (data: ProposalTemplateForm) => {
      if (template?.id) {
        return apiRequest("PUT", `/api/proposal-templates/${template.id}`, data);
      } else {
        return apiRequest("POST", "/api/proposal-templates", { ...data, isDefault: true });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates/default"] });
      toast({
        title: "Success",
        description: "Proposal template saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save proposal template",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProposalTemplateForm) => {
    saveMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading template...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-5xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <FileText className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Proposal Template</h1>
        </div>
        <p className="text-muted-foreground">
          Customize your default proposal template. These sections will be pre-filled when creating new proposals.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Template Settings
              </CardTitle>
              <CardDescription>
                Basic template information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Default Template" {...field} data-testid="input-template-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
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
                  <CardDescription>
                    Default title and opening content for your proposals
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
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
                        <FormDescription>
                          Main heading for your proposals (before client name)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="defaultExecutiveSummary"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Executive Summary Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="We are pleased to submit this proposal..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-executive-summary"
                          />
                        </FormControl>
                        <FormDescription>
                          Opening paragraph that introduces your proposal
                        </FormDescription>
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
                  <CardDescription>
                    Main sections of your proposal document
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="defaultScopeTemplate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Scope & Location Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="This proposal outlines the comprehensive plan..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-scope"
                          />
                        </FormControl>
                        <FormDescription>
                          Project scope and location details
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="defaultValueProposition"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Value Proposition Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="By entrusting our company with this project..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-value-proposition"
                          />
                        </FormControl>
                        <FormDescription>
                          Partnership benefits and strategic value
                        </FormDescription>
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
                  <CardDescription>
                    Timeline and requirements information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="defaultLogistics"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Logistics & Requirements Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="General requirements and site resources..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-logistics"
                          />
                        </FormControl>
                        <FormDescription>
                          Project requirements and customer obligations
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="defaultTimeline"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Timeline & Completion Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Project duration and schedule..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-timeline"
                          />
                        </FormControl>
                        <FormDescription>
                          Project schedule and milestone information
                        </FormDescription>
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
                  <CardDescription>
                    Legal and warranty information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="defaultWarranty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Warranty Information Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Warranty coverage and terms..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-warranty"
                          />
                        </FormControl>
                        <FormDescription>
                          Product and workmanship warranty details
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="defaultTerms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Terms & Conditions Template</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Payment terms, conditions, and legal information..." 
                            className="min-h-[150px]" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="textarea-terms"
                          />
                        </FormControl>
                        <FormDescription>
                          Default terms and conditions for proposals
                        </FormDescription>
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
              type="submit" 
              disabled={saveMutation.isPending}
              data-testid="button-save-template"
            >
              <Save className="mr-2 h-4 w-4" />
              {saveMutation.isPending ? "Saving..." : "Save Template"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
