import { useState, useRef, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, CheckCircle2, Loader2, FileText, PenTool } from "lucide-react";
import { format } from "date-fns";
import QuotePreview from "@/components/quote/quote-preview";
import { apiRequest } from "@/lib/queryClient";
import type { QuoteWithDetails, QuoteFormField } from "@shared/schema";

interface SigningPageData {
  quote: QuoteWithDetails;
  formFields: QuoteFormField[];
  alreadySigned: boolean;
}

interface FieldResponse {
  fieldId: string;
  quoteId: string;
  value: string;
}

export default function SigningPage() {
  const { token } = useParams();
  const [clientName, setClientName] = useState("");
  const [clientTitle, setClientTitle] = useState("");
  const [clientSignature, setClientSignature] = useState("");
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedForPreview, setSavedForPreview] = useState(false);
  const [previewData, setPreviewData] = useState<Record<string, string>>({});

  // Fetch quote and form fields by signing token (PUBLIC API)
  const { data, isLoading, error } = useQuery<SigningPageData>({
    queryKey: ['/api/sign', token],
    retry: false,
  });

  // Set default dates to today
  useEffect(() => {
    if (data?.formFields) {
      const defaultDates: Record<string, Date> = {};
      data.formFields.forEach((field) => {
        if (field.fieldType === 'date') {
          defaultDates[field.id] = new Date();
        }
      });
      setDates(defaultDates);
    }
  }, [data?.formFields]);

  // Submit signature mutation
  const submitMutation = useMutation({
    mutationFn: async (responses: FieldResponse[]) => {
      return apiRequest('POST', `/api/sign/${token}`, { responses });
    },
    onSuccess: () => {
      setSubmitted(true);
      // Note: We don't need queryClient here since this is a public page
      // The quote owner's cache will be invalidated by the backend notification system
    },
    onError: (error: any) => {
      alert(error.message || 'Failed to submit signature. Please try again.');
    },
  });

  const handleSaveForPreview = () => {
    if (!data?.formFields) return;

    // Collect all field values for preview
    const previewValues: Record<string, string> = {};
    let hasErrors = false;

    for (const field of data.formFields) {
      let value = '';

      if (field.fieldType === 'text') {
        value = fieldValues[field.id] || '';
      } else if (field.fieldType === 'signature') {
        const sigCanvas = signatureRefs.current[field.id];
        if (sigCanvas && !sigCanvas.isEmpty()) {
          value = sigCanvas.toDataURL();
        }
      } else if (field.fieldType === 'date') {
        if (dates[field.id]) {
          value = format(dates[field.id], 'PPP');
        }
      }

      if (field.required && !value) {
        hasErrors = true;
        alert(`Please fill in the required field: ${field.label}`);
        return;
      }

      if (value) {
        previewValues[field.label] = value;
      }
    }

    if (!hasErrors) {
      setPreviewData(previewValues);
      setSavedForPreview(true);
    }
  };

  const handleSubmit = () => {
    if (!data?.formFields || !data?.quote) return;

    if (!savedForPreview) {
      alert('Please save your information first to preview it, then click Sign to finalize.');
      return;
    }

    // Validate all required fields are filled
    const responses: FieldResponse[] = [];
    let hasErrors = false;

    for (const field of data.formFields) {
      let value = '';

      if (field.fieldType === 'text') {
        value = fieldValues[field.id] || '';
      } else if (field.fieldType === 'signature') {
        const sigCanvas = signatureRefs.current[field.id];
        if (sigCanvas && !sigCanvas.isEmpty()) {
          value = sigCanvas.toDataURL();
        }
      } else if (field.fieldType === 'date') {
        if (dates[field.id]) {
          value = dates[field.id].toISOString();
        }
      }

      if (field.required && !value) {
        hasErrors = true;
        alert(`Please fill in the required field: ${field.label}`);
        return;
      }

      if (value) {
        responses.push({
          fieldId: field.id,
          quoteId: data.quote.id,
          value,
        });
      }
    }

    if (!hasErrors) {
      submitMutation.mutate(responses);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Invalid Link</CardTitle>
            <CardDescription>
              This signing link is invalid or has expired.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (data.alreadySigned) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              Already Signed
            </CardTitle>
            <CardDescription>
              This proposal has already been signed on {data.quote.signedAt ? format(new Date(data.quote.signedAt), 'PPP') : 'a previous date'}.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              Proposal Signed Successfully!
            </CardTitle>
            <CardDescription>
              Thank you for signing this proposal. A confirmation has been sent to the contractor.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const { quote, formFields } = data;

  // DocuSeal-style split layout
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Top Header */}
      <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-gray-700" />
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              {quote.title || 'Proposal'}
            </h1>
            <p className="text-sm text-gray-500">
              Review and sign this proposal
            </p>
          </div>
        </div>
        <Button
          size="lg"
          data-testid="button-sign-submit"
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
          className="min-w-[140px]"
        >
          {submitMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing...
            </>
          ) : (
            <>
              <PenTool className="mr-2 h-4 w-4" />
              Sign
            </>
          )}
        </Button>
      </div>

      {/* Main Content: Split View */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Document Preview */}
        <div className="flex-1 overflow-auto bg-gray-50 p-6">
          <div className="max-w-4xl mx-auto">
            <QuotePreview quote={quote} clientSignatureData={savedForPreview ? previewData : undefined} />
          </div>
        </div>

        {/* Right: Fields Sidebar */}
        <div className="w-96 bg-white border-l flex flex-col overflow-hidden">
          <div className="p-4 border-b bg-gray-50">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <PenTool className="h-5 w-5" />
              Fields to Complete
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Fill in all required fields below
            </p>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-6">
            {!savedForPreview && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-900">
                  Fill in your information below, then click <strong>"Save & Preview"</strong> to see how it will appear in the document.
                </p>
              </div>
            )}
            
            {savedForPreview && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-green-900">
                  ✓ Your information has been saved. Review the document on the left, then click <strong>"Sign"</strong> at the top to finalize.
                </p>
              </div>
            )}

            {formFields.map((field, index) => (
              <div key={field.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold">
                    {index + 1}
                  </div>
                  <Label htmlFor={`field-${field.id}`} className="text-sm font-medium">
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </Label>
                </div>

                {field.fieldType === 'text' && (
                  <Input
                    id={`field-${field.id}`}
                    data-testid={`input-field-${index}`}
                    placeholder={field.placeholder || field.label}
                    value={fieldValues[field.id] || ''}
                    onChange={(e) => setFieldValues({ ...fieldValues, [field.id]: e.target.value })}
                    className="w-full"
                  />
                )}

                {field.fieldType === 'signature' && (
                  <div>
                    <div className="border-2 border-gray-300 rounded-lg overflow-hidden bg-white" data-testid={`signature-canvas-${index}`}>
                      <SignatureCanvas
                        ref={(ref) => {
                          signatureRefs.current[field.id] = ref;
                        }}
                        canvasProps={{
                          className: 'w-full h-32 cursor-crosshair',
                        }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-xs"
                      data-testid={`button-clear-signature-${index}`}
                      onClick={() => {
                        signatureRefs.current[field.id]?.clear();
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                )}

                {field.fieldType === 'date' && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        data-testid={`button-date-picker-${index}`}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dates[field.id] ? format(dates[field.id], 'PPP') : 'Select date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={dates[field.id]}
                        onSelect={(date) => {
                          if (date) {
                            setDates({ ...dates, [field.id]: date });
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            ))}
          </div>

          {/* Save & Preview Button */}
          <div className="p-4 border-t bg-white">
            <Button
              className="w-full"
              size="lg"
              variant={savedForPreview ? "outline" : "default"}
              data-testid="button-save-preview"
              onClick={handleSaveForPreview}
            >
              {savedForPreview ? (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
                  Update Preview
                </>
              ) : (
                'Save & Preview'
              )}
            </Button>
          </div>

          {/* Bottom sticky submit button for mobile */}
          <div className="p-4 border-t bg-gray-50 md:hidden">
            <Button
              className="w-full"
              size="lg"
              data-testid="button-sign-submit-mobile"
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing...
                </>
              ) : (
                <>
                  <PenTool className="mr-2 h-4 w-4" />
                  Sign Proposal
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
