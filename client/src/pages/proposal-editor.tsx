import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Save, Send, ArrowLeft, Eye, BookTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ProposalForm, { ProposalFormRef } from "@/components/proposal/proposal-form";
import QuotePreview from "@/components/quote/quote-preview";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ProposalWithDetails } from "@shared/schema";
import { generateQuotePDF, downloadPDF } from "@/lib/pdf-generator";
import { UpgradeModal } from "@/components/upgrade-modal";

export default function ProposalEditor() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [previewData, setPreviewData] = useState<ProposalWithDetails | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const proposalFormRef = useRef<ProposalFormRef>(null);

  const isEditing = !!id;
  const [loadedTemplateData, setLoadedTemplateData] = useState<any>(null);

  // Load template data from localStorage if coming from template page
  useEffect(() => {
    if (!isEditing) {
      const storedTemplateData = localStorage.getItem('proposalTemplateData');
      if (storedTemplateData) {
        try {
          const parsedData = JSON.parse(storedTemplateData);
          setLoadedTemplateData(parsedData);
          // Clear localStorage after loading to avoid reusing on subsequent visits
          localStorage.removeItem('proposalTemplateData');
          toast({
            title: "Template loaded",
            description: "Proposal sections pre-filled from template",
          });
        } catch (error) {
          console.error("Error loading template data:", error);
        }
      }
    }
  }, [isEditing, toast]);

  const { data: userData } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const company = (companyData as any)?.company;

  const { data: templatesData } = useQuery({
    queryKey: ["/api/proposal-templates"],
    enabled: !isEditing, // Only load templates when creating new proposal
  });

  const templates = (templatesData as any)?.templates || [];
  const selectedTemplate = templates.find((t: any) => t.id === selectedTemplateId);

  const urlParams = new URLSearchParams(window.location.search);
  const urlPrefilledData = {
    billTo: urlParams.get('billTo') || urlParams.get('clientName') || urlParams.get('name') || '',
    projectTitle: urlParams.get('projectTitle') || urlParams.get('title') || '',
    serviceType: urlParams.get('serviceType') || urlParams.get('customService') || urlParams.get('leadType') || '',
    clientEmail: urlParams.get('clientEmail') || urlParams.get('email') || '',
    clientPhone: urlParams.get('clientPhone') || urlParams.get('phone') || '',
    clientAddress: urlParams.get('clientAddress') || urlParams.get('address') || '',
    clientCompany: urlParams.get('clientCompany') || urlParams.get('company') || urlParams.get('name') || '',
  };

  const { data: proposalData, isLoading } = useQuery({
    queryKey: ["/api/proposals", id],
    enabled: isEditing,
    refetchOnMount: "always",
  });

  // Extract proposal - it comes back as a flat object, not nested
  const proposal = (proposalData as any) as ProposalWithDetails | undefined;
  
  console.log("Proposal Editor - isLoading:", isLoading, "proposalData:", proposalData, "proposal:", proposal);

  const createProposalMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/proposals", data);
      return response.json();
    },
    onSuccess: () => {
      // Don't navigate here - let the caller decide (handleSave will navigate, handleSend won't)
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/quote-limit"] });
    },
    onError: (error: any) => {
      if (error.message && error.message.includes("Monthly quote limit reached")) {
        setShowUpgradeModal(true);
      } else {
        toast({ 
          title: "Error creating proposal", 
          description: error.message,
          variant: "destructive" 
        });
      }
    },
  });

  const updateProposalMutation = useMutation({
    mutationFn: async (data: Partial<ProposalWithDetails>) => {
      const response = await apiRequest("PUT", `/api/proposals/${id}`, data);
      return response.json();
    },
    onSuccess: async () => {
      toast({ title: "Proposal updated successfully" });
      // Remove cache and force refetch
      queryClient.removeQueries({ queryKey: ["/api/proposals", id] });
      await queryClient.refetchQueries({ queryKey: ["/api/proposals", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      // Stay in edit mode after updating, don't navigate away
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating proposal", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleDownloadPDF = async () => {
    if (!proposal) {
      toast({
        title: "Unable to generate PDF",
        description: "Please save the proposal first",
        variant: "destructive"
      });
      return;
    }

    setIsGeneratingPDF(true);
    try {
      const pdfBlob = await generateQuotePDF(proposal);
      downloadPDF(pdfBlob, `Proposal-${proposal.number}.pdf`);
      toast({ title: "PDF downloaded successfully" });
    } catch (error: any) {
      toast({
        title: "Error generating PDF",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const sendProposalMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      const response = await apiRequest("POST", `/api/proposals/${proposalId}/send`, {});
      return response.json();
    },
    onSuccess: (data) => {
      toast({ 
        title: "Proposal sent successfully",
        description: data.message 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/proposals", id] });
      navigate("/proposals");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error sending proposal", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSave = async (proposalData: any, lineItems: any[]) => {
    const dataToSave = {
      ...proposalData,
      status: "draft",
      lineItems
    };

    if (isEditing) {
      updateProposalMutation.mutate(dataToSave);
    } else {
      createProposalMutation.mutate(dataToSave, {
        onSuccess: (response: any) => {
          toast({ title: "Proposal saved successfully" });
          const proposalId = response?.proposal?.id;
          if (proposalId) {
            // Navigate to edit mode with the new proposal ID
            navigate(`/proposals/${proposalId}/edit`);
          } else {
            // Fallback to proposals list if no ID
            navigate("/proposals");
          }
        }
      });
    }
  };

  const handleSend = async (proposalData: any, lineItems: any[]) => {
    console.log("=== SEND BUTTON CLICKED ===");
    console.log("Creating proposal and sending to Traffic CRM...");
    
    const dataToSend = {
      ...proposalData,
      lineItems
    };

    if (isEditing) {
      updateProposalMutation.mutate(dataToSend, {
        onSuccess: (response: any) => {
          console.log("Proposal updated, now sending to Traffic:", response);
          const proposalId = response?.proposal?.id || id;
          if (proposalId) {
            sendProposalMutation.mutate(proposalId);
          } else {
            console.error("No proposal ID found in response!");
          }
        }
      });
    } else {
      createProposalMutation.mutate(dataToSend, {
        onSuccess: (response: any) => {
          console.log("Proposal created successfully:", response);
          console.log("Proposal ID:", response?.proposal?.id);
          const proposalId = response?.proposal?.id;
          if (proposalId) {
            console.log("Now sending to Traffic CRM with ID:", proposalId);
            sendProposalMutation.mutate(proposalId);
          } else {
            console.error("No proposal ID found in response! Response:", response);
            toast({
              title: "Error",
              description: "Could not send to Traffic - proposal was created but ID is missing",
              variant: "destructive"
            });
          }
        }
      });
    }
  };

  const handlePreview = () => {
    if (proposalFormRef.current) {
      const currentFormData = proposalFormRef.current.getCurrentFormData();
      // Merge provider signature fields from company settings
      const dataWithProviderSignature = {
        ...currentFormData,
        providerSignature: company?.providerSignature || null,
        providerSignatureName: company?.providerSignatureName || null,
        providerSignatureTitle: company?.providerSignatureTitle || null,
      } as any;
      setPreviewData(dataWithProviderSignature);
    } else if (proposal) {
      setPreviewData(proposal);
    }
    setIsPreviewOpen(true);
  };

  // Save proposal as template mutation
  const saveAsTemplateMutation = useMutation({
    mutationFn: async (templateData: any) => {
      const response = await apiRequest("POST", "/api/proposal-templates", templateData);
      return response.json();
    },
    onSuccess: () => {
      toast({ 
        title: "Template saved successfully",
        description: "Your proposal has been saved as a template for future use" 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/proposal-templates"] });
      setShowSaveTemplateDialog(false);
      setTemplateName("");
      setTemplateDescription("");
    },
    onError: (error: any) => {
      toast({ 
        title: "Error saving template", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSaveAsTemplate = () => {
    if (!proposalFormRef.current) {
      toast({
        title: "Unable to save template",
        description: "Please try again",
        variant: "destructive"
      });
      return;
    }

    const currentData = proposalFormRef.current.getCurrentFormData() as any;
    
    saveAsTemplateMutation.mutate({
      name: templateName,
      description: templateDescription,
      defaultProposalTitle: currentData.proposalTitle || "",
      defaultExecutiveSummary: currentData.executiveSummary || "",
      defaultScopeTemplate: currentData.scopeOverview || "",
      defaultValueProposition: currentData.valueProposition || "",
      defaultLogistics: currentData.projectLogistics || "",
      defaultTimeline: currentData.projectTimeline || "",
      defaultServiceAgreement: currentData.serviceAgreement || "",
      defaultWarranty: currentData.warrantyInfo || "",
      defaultTerms: currentData.terms || "",
      companyTagline: "", // Can add if needed
    });
  };

  if (isEditing && isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium">Loading proposal...</div>
          <div className="text-sm text-muted-foreground">Please wait while we fetch the proposal details.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.history.back()}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  {proposal?.number ? `Edit Proposal ${proposal.number}` : 'New Proposal'}
                </h1>
                <p className="text-sm text-gray-500">
                  {proposal?.id ? 'Modify existing proposal' : "Draft - Number will be assigned when saved"}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  if (proposalFormRef.current) {
                    const currentData = proposalFormRef.current.getCurrentFormData();
                    // Merge provider signature fields from company settings
                    const dataWithProviderSignature = {
                      ...currentData,
                      providerSignature: company?.providerSignature || null,
                      providerSignatureName: company?.providerSignatureName || null,
                      providerSignatureTitle: company?.providerSignatureTitle || null,
                    } as any;
                    setPreviewData(dataWithProviderSignature);
                    setIsPreviewOpen(true);
                  }
                }}
                className="border-gray-300"
              >
                <Eye className="mr-2 h-4 w-4" />
                Preview
              </Button>

              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => setShowSaveTemplateDialog(true)}
                className="border-gray-300"
                data-testid="button-save-template"
              >
                <BookTemplate className="mr-2 h-4 w-4" />
                Save to Template
              </Button>

              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => {
                  if (proposalFormRef.current) {
                    proposalFormRef.current.submitSave();
                  }
                }}
                disabled={createProposalMutation.isPending || updateProposalMutation.isPending}
                className="border-gray-300"
                data-testid="button-save-draft"
              >
                {(createProposalMutation.isPending || updateProposalMutation.isPending) ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save
                  </>
                )}
              </Button>

              <Button
                size="sm"
                type="button"
                onClick={() => {
                  if (proposalFormRef.current) {
                    proposalFormRef.current.submitSend();
                  }
                }}
                disabled={createProposalMutation.isPending || updateProposalMutation.isPending || sendProposalMutation.isPending}
                data-testid="button-send-proposal"
              >
                {sendProposalMutation.isPending ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Proposal
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {!isEditing && templates.length > 0 && (
            <div className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="max-w-5xl mx-auto">
                <Label htmlFor="template-selector" className="text-sm font-medium text-gray-700 mb-2 block">
                  Start from Template (Optional)
                </Label>
                <Select value={selectedTemplateId} onValueChange={(value) => setSelectedTemplateId(value === "none" ? "" : value)}>
                  <SelectTrigger id="template-selector" className="w-full max-w-md" data-testid="select-template">
                    <SelectValue placeholder="Select a template to get started..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None - Start from scratch</SelectItem>
                    {templates.map((template: any) => (
                      <SelectItem key={template.id} value={template.id} data-testid={`template-option-${template.id}`}>
                        {template.name}
                        {template.isSystemTemplate && " (System)"}
                        {template.description && ` - ${template.description}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedTemplate && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {selectedTemplate.description || "Using this template will pre-fill proposal sections"}
                  </p>
                )}
              </div>
            </div>
          )}
          {/* Don't render form until we have data when editing */}
          {isEditing && isLoading ? (
            <div className="flex items-center justify-center p-12">
              <p className="text-muted-foreground">Loading proposal...</p>
            </div>
          ) : (
            <ProposalForm
              key={isEditing ? id : 'new'}
              ref={proposalFormRef}
              proposal={proposal as any}
              urlPrefilledData={!isEditing ? urlPrefilledData : undefined}
              templateData={!isEditing ? (loadedTemplateData || (selectedTemplate ? selectedTemplate : undefined)) : undefined}
              onSave={handleSave}
              onSend={handleSend}
              isLoading={createProposalMutation.isPending || updateProposalMutation.isPending}
              onPreviewData={setPreviewData as any}
              proposalId={isEditing && id ? id : undefined}
            />
          )}
        </div>

        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>
                Preview Proposal
              </DialogTitle>
            </DialogHeader>
            <QuotePreview quote={previewData || proposal} />
          </DialogContent>
        </Dialog>

        {/* Save to Template Dialog */}
        <Dialog open={showSaveTemplateDialog} onOpenChange={setShowSaveTemplateDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Save Proposal as Template</DialogTitle>
              <DialogDescription>
                Save this proposal configuration as a reusable template. The template will include all proposal sections and content.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="template-name">Template Name *</Label>
                <Input
                  id="template-name"
                  placeholder="e.g., General Business Proposal"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  data-testid="input-template-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="template-description">Description (Optional)</Label>
                <Textarea
                  id="template-description"
                  placeholder="Describe what this template is for..."
                  value={templateDescription}
                  onChange={(e) => setTemplateDescription(e.target.value)}
                  rows={3}
                  data-testid="input-template-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setShowSaveTemplateDialog(false);
                  setTemplateName("");
                  setTemplateDescription("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveAsTemplate}
                disabled={!templateName.trim() || saveAsTemplateMutation.isPending}
                data-testid="button-confirm-save-template"
              >
                {saveAsTemplateMutation.isPending ? "Saving..." : "Save Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <UpgradeModal
          open={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          feature="Creating more than 10 quotes per month"
          currentTier={(userData as any)?.user?.subscriptionTier || "free"}
          requiredTier="premium"
        />
      </div>
  );
}
