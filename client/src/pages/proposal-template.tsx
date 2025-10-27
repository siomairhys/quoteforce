import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { FileText, Save, Building2, Plus, Edit, Copy, Trash2, Star, StarOff } from "lucide-react";
import { insertProposalTemplateSchema, updateProposalTemplateSchema } from "@shared/schema";
import { z } from "zod";

const proposalTemplateFormSchema = insertProposalTemplateSchema.omit({ userId: true }).extend({
  name: z.string().min(1, "Template name is required"),
});

type ProposalTemplateForm = z.infer<typeof proposalTemplateFormSchema>;

export default function ProposalTemplatePage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  const { data: templatesData, isLoading } = useQuery({
    queryKey: ["/api/proposal-templates"],
  });

  const templates = (templatesData as any)?.templates || [];

  const form = useForm<ProposalTemplateForm>({
    resolver: zodResolver(proposalTemplateFormSchema),
    defaultValues: {
      name: "",
      description: "",
      companyTagline: "",
      defaultProposalTitle: "",
      defaultExecutiveSummary: "",
      defaultScopeTemplate: "",
      defaultValueProposition: "",
      defaultLogistics: "",
      defaultTimeline: "",
      defaultWarranty: "",
      defaultTerms: "",
      isDefault: false,
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: ProposalTemplateForm) => {
      if (editingTemplate?.id) {
        return apiRequest("PUT", `/api/proposal-templates/${editingTemplate.id}`, data);
      } else {
        return apiRequest("POST", "/api/proposal-templates", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Template saved successfully",
      });
      setShowEditor(false);
      setEditingTemplate(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save template",
        variant: "destructive",
      });
    },
  });

  const cloneMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return apiRequest("POST", `/api/proposal-templates/${templateId}/clone`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Template cloned successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clone template",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return apiRequest("DELETE", `/api/proposal-templates/${templateId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Template deleted successfully",
      });
      setDeleteConfirmId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete template",
        variant: "destructive",
      });
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return apiRequest("PUT", `/api/proposal-templates/${templateId}`, { isDefault: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      toast({
        title: "Success",
        description: "Default template updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to set default template",
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    form.reset({
      name: "",
      description: "",
      companyTagline: "",
      defaultProposalTitle: "",
      defaultExecutiveSummary: "",
      defaultScopeTemplate: "",
      defaultValueProposition: "",
      defaultLogistics: "",
      defaultTimeline: "",
      defaultWarranty: "",
      defaultTerms: "",
      isDefault: false,
    });
    setEditingTemplate(null);
    setShowEditor(true);
  };

  const handleEdit = (template: any) => {
    form.reset(template);
    setEditingTemplate(template);
    setShowEditor(true);
  };

  const handleClone = (templateId: string) => {
    cloneMutation.mutate(templateId);
  };

  const handleDelete = (templateId: string) => {
    setDeleteConfirmId(templateId);
  };

  const handleSetDefault = (templateId: string) => {
    setDefaultMutation.mutate(templateId);
  };

  const handleUseTemplate = (template: any) => {
    // Store template data in localStorage for the proposal editor to use
    const templateData = {
      proposalTitle: template.defaultProposalTitle || '',
      executiveSummary: template.defaultExecutiveSummary || '',
      scopeOverview: template.defaultScopeTemplate || '',
      valueProposition: template.defaultValueProposition || '',
      logistics: template.defaultLogistics || '',
      timeline: template.defaultTimeline || '',
      warranty: template.defaultWarranty || '',
      terms: template.defaultTerms || '',
      companyTagline: template.companyTagline || '',
    };

    localStorage.setItem('proposalTemplateData', JSON.stringify(templateData));

    toast({
      title: "Template loaded",
      description: "Template will be applied to your new proposal",
    });

    // Navigate to create new proposal
    setLocation('/proposals/new');
  };

  const onSubmit = (data: ProposalTemplateForm) => {
    saveMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading templates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">Proposal Templates</h1>
              <p className="text-muted-foreground">
                Manage your proposal templates. System templates can be cloned and customized.
              </p>
            </div>
          </div>
          <Button onClick={handleCreate} data-testid="button-create-template">
            <Plus className="mr-2 h-4 w-4" />
            Create Template
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates.map((template: any) => (
          <Card key={template.id} className="relative" data-testid={`card-template-${template.id}`}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="flex items-center gap-2">
                    {template.name}
                    {template.isSystemTemplate && (
                      <Badge variant="secondary" data-testid={`badge-system-${template.id}`}>System</Badge>
                    )}
                    {template.isDefault && (
                      <Badge variant="default" data-testid={`badge-default-${template.id}`}>Default</Badge>
                    )}
                  </CardTitle>
                  {template.description && (
                    <CardDescription className="mt-2">
                      {template.description}
                    </CardDescription>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Button 
                  variant="default" 
                  size="sm" 
                  onClick={() => handleUseTemplate(template)}
                  className="bg-primary hover:bg-primary/90"
                  data-testid={`button-use-${template.id}`}
                >
                  <FileText className="mr-1 h-3 w-3" />
                  Use Template
                </Button>
                {!template.isSystemTemplate && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleEdit(template)}
                    data-testid={`button-edit-${template.id}`}
                  >
                    <Edit className="mr-1 h-3 w-3" />
                    Edit
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleClone(template.id)}
                  disabled={cloneMutation.isPending}
                  data-testid={`button-clone-${template.id}`}
                >
                  <Copy className="mr-1 h-3 w-3" />
                  Clone
                </Button>
                {!template.isSystemTemplate && !template.isDefault && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleSetDefault(template.id)}
                    disabled={setDefaultMutation.isPending}
                    data-testid={`button-set-default-${template.id}`}
                  >
                    <Star className="mr-1 h-3 w-3" />
                    Set Default
                  </Button>
                )}
                {!template.isSystemTemplate && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleDelete(template.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-${template.id}`}
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Delete
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Template Editor Dialog */}
      <Dialog open={showEditor} onOpenChange={setShowEditor}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? `Edit Template: ${editingTemplate.name}` : "Create New Template"}
            </DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Template Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Template Name</FormLabel>
                        <FormControl>
                          <Input placeholder="My Template" {...field} data-testid="input-template-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Brief description of when to use this template" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-template-description"
                          />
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
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowEditor(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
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
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmId !== null} onOpenChange={() => setDeleteConfirmId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this template? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)}
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
