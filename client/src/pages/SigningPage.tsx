import { useState, useRef, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import SignatureCanvas from "react-signature-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, CheckCircle2, Loader2 } from "lucide-react";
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
  const [, navigate] = useLocation();
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [dates, setDates] = useState<Record<string, Date>>({});
  const signatureRefs = useRef<Record<string, SignatureCanvas | null>>({});
  const [submitted, setSubmitted] = useState(false);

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
    },
    onError: (error: any) => {
      alert(error.message || 'Failed to submit signature. Please try again.');
    },
  });

  const handleSubmit = () => {
    if (!data?.formFields || !data?.quote) return;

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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Preview the proposal */}
      <QuotePreview quote={quote} />

      {/* Signature Form Section */}
      <div className="max-w-4xl mx-auto px-4 pb-12">
        <Card>
          <CardHeader>
            <CardTitle>Sign Proposal</CardTitle>
            <CardDescription>
              Please fill in the required information below to accept this proposal.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {formFields.map((field, index) => (
              <div key={field.id} className="space-y-2">
                <Label htmlFor={`field-${field.id}`}>
                  {field.label}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </Label>

                {field.fieldType === 'text' && (
                  <Input
                    id={`field-${field.id}`}
                    data-testid={`input-field-${index}`}
                    placeholder={field.placeholder || field.label}
                    value={fieldValues[field.id] || ''}
                    onChange={(e) => setFieldValues({ ...fieldValues, [field.id]: e.target.value })}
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
                          className: 'w-full h-40 cursor-crosshair',
                        }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      data-testid={`button-clear-signature-${index}`}
                      onClick={() => {
                        signatureRefs.current[field.id]?.clear();
                      }}
                    >
                      Clear Signature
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
                    <PopoverContent className="w-auto p-0">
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

            <Button
              className="w-full"
              size="lg"
              data-testid="button-sign-submit"
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Sign & Accept Proposal'
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
