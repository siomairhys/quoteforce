import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PenTool, Link as LinkIcon, X, Plus, Copy, CheckCircle2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { QuoteFormField } from "@shared/schema";

interface ESignatureManagerProps {
  quoteId: string;
}

export function ESignatureManager({ quoteId }: ESignatureManagerProps) {
  const { toast } = useToast();
  const [showAddFieldDialog, setShowAddFieldDialog] = useState(false);
  const [showSigningLinkDialog, setShowSigningLinkDialog] = useState(false);
  const [signingUrl, setSigningUrl] = useState("");
  const [copied, setCopied] = useState(false);

  // Form field state
  const [fieldType, setFieldType] = useState<string>("text");
  const [fieldLabel, setFieldLabel] = useState("");
  const [fieldPlaceholder, setFieldPlaceholder] = useState("");
  const [fieldRequired, setFieldRequired] = useState(true);

  // Fetch form fields
  const { data: formFields, isLoading } = useQuery<QuoteFormField[]>({
    queryKey: ["/api/quotes", quoteId, "form-fields"],
    enabled: !!quoteId && quoteId !== "preview",
  });

  // Generate signing link mutation
  const generateLinkMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/quotes/${quoteId}/generate-signing-link`, {});
      return response.json();
    },
    onSuccess: (data) => {
      setSigningUrl(data.signingUrl);
      setCopied(false); // Reset copied state for new link
      setShowSigningLinkDialog(true);
      toast({ title: "New signing link generated successfully!" });
      // Invalidate the quote to reflect new signing token
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", quoteId] });
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error generating signing link",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleGenerateLink = () => {
    // Clear previous URL to avoid showing stale data
    setSigningUrl("");
    setCopied(false);
    generateLinkMutation.mutate();
  };

  // Add field mutation
  const addFieldMutation = useMutation({
    mutationFn: async (fieldData: any) => {
      const response = await apiRequest('POST', `/api/quotes/${quoteId}/form-fields`, fieldData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", quoteId, "form-fields"] });
      setShowAddFieldDialog(false);
      setFieldLabel("");
      setFieldPlaceholder("");
      setFieldType("text");
      toast({ title: "Field added successfully!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error adding field",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete field mutation
  const deleteFieldMutation = useMutation({
    mutationFn: async (fieldId: string) => {
      const response = await apiRequest('DELETE', `/api/form-fields/${fieldId}`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes", quoteId, "form-fields"] });
      toast({ title: "Field deleted successfully!" });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting field",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddField = () => {
    if (!fieldLabel.trim()) {
      toast({
        title: "Validation error",
        description: "Field label is required",
        variant: "destructive",
      });
      return;
    }

    addFieldMutation.mutate({
      fieldType,
      label: fieldLabel,
      placeholder: fieldPlaceholder || null,
      required: fieldRequired,
      section: "signature",
      sortOrder: formFields?.length || 0,
    });
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(signingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Link copied to clipboard!" });
  };

  const fields = formFields || [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PenTool className="h-5 w-5" />
            E-Signature Fields
          </CardTitle>
          <CardDescription>
            Add fields for clients to fill out when signing this proposal
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Field List */}
          {fields.length > 0 ? (
            <div className="space-y-2">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                  data-testid={`field-item-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium capitalize">{field.fieldType}</span>
                    <span className="text-sm text-muted-foreground">{field.label}</span>
                    {field.required && <span className="text-xs text-red-500">Required</span>}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    data-testid={`button-delete-field-${index}`}
                    onClick={() => deleteFieldMutation.mutate(field.id)}
                    disabled={deleteFieldMutation.isPending}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No e-signature fields added yet
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              data-testid="button-add-field"
              onClick={() => setShowAddFieldDialog(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Field
            </Button>

            {fields.length > 0 && (
              <Button
                variant="default"
                size="sm"
                data-testid="button-generate-link"
                onClick={handleGenerateLink}
                disabled={generateLinkMutation.isPending}
              >
                <LinkIcon className="mr-2 h-4 w-4" />
                {generateLinkMutation.isPending ? "Generating..." : "Generate New Signing Link"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Field Dialog */}
      <Dialog open={showAddFieldDialog} onOpenChange={setShowAddFieldDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add E-Signature Field</DialogTitle>
            <DialogDescription>
              Add a field for the client to fill out when signing
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="field-type">Field Type</Label>
              <Select value={fieldType} onValueChange={setFieldType}>
                <SelectTrigger id="field-type" data-testid="select-field-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text Input</SelectItem>
                  <SelectItem value="signature">Signature</SelectItem>
                  <SelectItem value="date">Date</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="field-label">Label *</Label>
              <Input
                id="field-label"
                data-testid="input-field-label"
                placeholder="e.g., Customer Name, Customer Signature"
                value={fieldLabel}
                onChange={(e) => setFieldLabel(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="field-placeholder">Placeholder (optional)</Label>
              <Input
                id="field-placeholder"
                data-testid="input-field-placeholder"
                placeholder="e.g., Enter your full name"
                value={fieldPlaceholder}
                onChange={(e) => setFieldPlaceholder(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="field-required"
                data-testid="checkbox-field-required"
                checked={fieldRequired}
                onChange={(e) => setFieldRequired(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="field-required" className="font-normal">
                Required field
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAddFieldDialog(false)}
              data-testid="button-cancel-add-field"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddField}
              disabled={addFieldMutation.isPending}
              data-testid="button-confirm-add-field"
            >
              {addFieldMutation.isPending ? "Adding..." : "Add Field"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Signing Link Dialog */}
      <Dialog open={showSigningLinkDialog} onOpenChange={setShowSigningLinkDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {copied ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <LinkIcon className="h-5 w-5" />}
              Signing Link Generated
            </DialogTitle>
            <DialogDescription>
              Share this unique link with your client to sign the proposal. Each time you generate a new link, the previous one will be replaced.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {signingUrl ? (
              <>
                <div className="p-3 bg-muted rounded-lg break-all text-sm font-mono">
                  {signingUrl}
                </div>

                <Button
                  className="w-full"
                  onClick={handleCopyLink}
                  data-testid="button-copy-link"
                >
                  <Copy className="mr-2 h-4 w-4" />
                  {copied ? "Copied!" : "Copy Link"}
                </Button>
              </>
            ) : (
              <div className="p-4 text-center text-muted-foreground">
                Generating link...
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowSigningLinkDialog(false)}
              data-testid="button-close-link-dialog"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
