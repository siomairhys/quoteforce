import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Plus, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import LineItemEditor from "@/components/quote/line-item-editor";
import { QuoteWithDetails, Client } from "@shared/schema";

const quoteFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  clientId: z.string().optional(),
  // Client details for inline creation
  clientName: z.string().optional(),
  clientEmail: z.string().optional(),
  clientPhone: z.string().optional(),
  clientAddress: z.string().optional(),
  clientCity: z.string().optional(),
  clientState: z.string().optional(),
  clientPostalCode: z.string().optional(),
  clientCountry: z.string().default("Philippines"),
  validUntil: z.string().optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  taxRate: z.string().default("0"),
});

type QuoteFormData = z.infer<typeof quoteFormSchema>;

interface QuoteFormProps {
  quote?: QuoteWithDetails;
  onSave: (quoteData: any, lineItems: any[]) => void;
  onSend: (quoteData: any, lineItems: any[]) => void;
  isLoading?: boolean;
}

export default function QuoteForm({ quote, onSave, onSend, isLoading }: QuoteFormProps) {
  const [lineItems, setLineItems] = useState<any[]>(quote?.lineItems || []);
  
  // Extract clientId from URL params for "Quote Again" functionality
  const urlParams = new URLSearchParams(window.location.search);
  const clientIdFromUrl = urlParams.get('clientId');

  const { data: clientsData } = useQuery({
    queryKey: ["/api/clients"],
  });

  const { data: companyData } = useQuery({
    queryKey: ["/api/company"],
  });

  const clients = (clientsData as any)?.clients || [];
  const company = (companyData as any)?.company;

  const form = useForm<QuoteFormData>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      title: quote?.title || "",
      description: quote?.description || "",
      clientId: quote?.clientId || clientIdFromUrl || "",
      clientName: quote?.client?.name || "",
      clientEmail: quote?.client?.email || "",
      clientPhone: quote?.client?.phone || "",
      clientAddress: quote?.client?.address || "",
      clientCity: quote?.client?.city || "",
      clientState: quote?.client?.state || "",
      clientPostalCode: quote?.client?.postalCode || "",
      clientCountry: quote?.client?.country || "Philippines",
      validUntil: quote?.validUntil ? new Date(quote.validUntil).toISOString().split('T')[0] : "",
      terms: quote?.terms || "",
      notes: quote?.notes || "",
      taxRate: quote?.taxRate || "0",
    },
  });

  // Calculate totals
  const subtotal = lineItems.reduce((sum, item) => sum + parseFloat(item.total || "0"), 0);
  const taxRate = parseFloat(form.watch("taxRate") || "0");
  const taxAmount = subtotal * (taxRate / 100);
  const total = subtotal + taxAmount;

  const handleSave = (formData: QuoteFormData) => {
    // Validate that we have either clientId or client details
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const quoteData = {
      ...formData,
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      total: total.toString(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      // Include client data for automatic creation
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        city: formData.clientCity || "",
        state: formData.clientState || "",
        postalCode: formData.clientPostalCode || "",
        country: formData.clientCountry || "Philippines",
      } : null
    };
    onSave(quoteData, lineItems);
  };

  const handleSend = (formData: QuoteFormData) => {
    // Validate that we have either clientId or client details
    if (!formData.clientId && !formData.clientName) {
      form.setError("clientName", { message: "Client name is required" });
      return;
    }

    const quoteData = {
      ...formData,
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      total: total.toString(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
      // Include client data for automatic creation
      clientData: formData.clientName ? {
        name: formData.clientName,
        email: formData.clientEmail || "",
        phone: formData.clientPhone || "",
        address: formData.clientAddress || "",
        city: formData.clientCity || "",
        state: formData.clientState || "",
        postalCode: formData.clientPostalCode || "",
        country: formData.clientCountry || "Philippines",
      } : null
    };
    onSend(quoteData, lineItems);
  };

  return (
    <div className="p-6 space-y-8">
      <Form {...form}>
        {/* Billed By & Billed To Information */}
        <div className="grid grid-cols-2 gap-8">
          {/* Billed By (Company Info) */}
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground text-sm font-medium uppercase tracking-wide">
                Billed By - Your Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Select disabled value="Philippines">
                  <SelectTrigger data-testid="select-company-country">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Philippines">🇵🇭 Philippines</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Input 
                  value={company?.name || ""} 
                  disabled 
                  placeholder="Your Business Name (required)"
                  data-testid="input-company-name"
                />
              </div>
              
              <div className="flex gap-2">
                <div className="flex items-center border border-border rounded-md px-3 py-2">
                  <span className="text-sm text-muted-foreground">🇵🇭 +63</span>
                </div>
                <Input 
                  value={company?.phone || ""} 
                  disabled 
                  placeholder="Phone number"
                  data-testid="input-company-phone"
                />
              </div>
              
              <div>
                <Input 
                  value={company?.address || ""} 
                  disabled 
                  placeholder="Address (optional)"
                  data-testid="input-company-address"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <Input 
                  value={company?.city || ""} 
                  disabled 
                  placeholder="City (optional)"
                  data-testid="input-company-city"
                />
                <Input 
                  value={company?.postalCode || ""} 
                  disabled 
                  placeholder="Postal Code / ZIP Code"
                  data-testid="input-company-postal"
                />
              </div>
              
              <div>
                <Input 
                  value={company?.state || ""} 
                  disabled 
                  placeholder="State (optional)"
                  data-testid="input-company-state"
                />
              </div>
              
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span>📧</span>
                  <span>Add Email</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Billed To (Client Info) */}
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground text-sm font-medium uppercase tracking-wide">
                Billed To - Client's Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <FormField
                  control={form.control}
                  name="clientCountry"
                  render={({ field }) => (
                    <FormItem>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-client-country">
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Philippines">🇵🇭 Philippines</SelectItem>
                          <SelectItem value="United States">🇺🇸 United States</SelectItem>
                          <SelectItem value="Canada">🇨🇦 Canada</SelectItem>
                          <SelectItem value="United Kingdom">🇬🇧 United Kingdom</SelectItem>
                          <SelectItem value="Australia">🇦🇺 Australia</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div>
                <FormField
                  control={form.control}
                  name="clientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="Client's Business Name (required)" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          data-testid="input-client-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Show existing client info if selected */}
              {form.watch("clientId") && (
                <div className="bg-muted/20 p-3 rounded-md">
                  <div className="text-sm font-medium mb-2">Selected Client:</div>
                  {(() => {
                    const selectedClient = clients.find((c: Client) => c.id === form.watch("clientId"));
                    return selectedClient ? (
                      <div className="text-sm space-y-1">
                        <div><strong>{selectedClient.name}</strong></div>
                        {selectedClient.email && <div>📧 {selectedClient.email}</div>}
                        {selectedClient.phone && <div>📞 {selectedClient.phone}</div>}
                        {selectedClient.address && <div>🏠 {selectedClient.address}</div>}
                      </div>
                    ) : null;
                  })()}
                </div>
              )}
              
              <div className="flex gap-2">
                <div className="flex items-center border border-border rounded-md px-3 py-2">
                  <span className="text-sm text-muted-foreground">🇵🇭 +63</span>
                </div>
                <FormField
                  control={form.control}
                  name="clientPhone"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input 
                          placeholder="Phone number" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          data-testid="input-client-phone"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div>
                <FormField
                  control={form.control}
                  name="clientAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="Address (optional)" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          data-testid="input-client-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="clientCity"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="City (optional)" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          data-testid="input-client-city"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="clientPostalCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="Postal Code / ZIP Code" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          data-testid="input-client-postal"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div>
                <FormField
                  control={form.control}
                  name="clientState"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          placeholder="State (optional)" 
                          {...field}
                          disabled={!!form.watch("clientId")}
                          data-testid="input-client-state"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div>
                <FormField
                  control={form.control}
                  name="clientEmail"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">📧</span>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="Add Email" 
                            {...field}
                            disabled={!!form.watch("clientId")}
                            data-testid="input-client-email"
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div>
                <div className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 cursor-pointer">
                  <span>+</span>
                  <span>Add Custom Fields</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quote Details */}
        <Card>
          <CardHeader>
            <CardTitle>Quote Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Project Title</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter project title" 
                        {...field} 
                        data-testid="input-project-title"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="validUntil"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Valid Until</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        {...field} 
                        data-testid="input-valid-until"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="taxRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tax Rate (%)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01" 
                        placeholder="0" 
                        {...field} 
                        data-testid="input-tax-rate"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter project description" 
                      {...field} 
                      rows={3}
                      data-testid="textarea-project-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Line Items */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Line Items
              <Button
                type="button"
                variant="outline"
                onClick={() => setLineItems([...lineItems, {
                  description: "",
                  details: "",
                  quantity: "1",
                  unitPrice: "0",
                  total: "0",
                  unit: "ea",
                  sortOrder: lineItems.length
                }])}
                data-testid="button-add-line-item"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Line Item
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LineItemEditor
              lineItems={lineItems}
              onChange={setLineItems}
            />
          </CardContent>
        </Card>

        {/* Quote Totals */}
        <Card>
          <CardContent className="pt-6">
            <div className="max-w-md ml-auto space-y-3">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span data-testid="text-subtotal">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Tax ({taxRate}%):</span>
                <span data-testid="text-tax-amount">${taxAmount.toFixed(2)}</span>
              </div>
              <div className="border-t border-border pt-3">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span data-testid="text-total">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Terms and Notes */}
        <div className="grid grid-cols-2 gap-8">
          <FormField
            control={form.control}
            name="terms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Terms & Conditions</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Enter terms and conditions" 
                    {...field} 
                    rows={6}
                    data-testid="textarea-terms"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Additional Notes</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Any additional notes or comments" 
                    {...field} 
                    rows={6}
                    data-testid="textarea-notes"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={form.handleSubmit(handleSave)}
            disabled={isLoading}
            data-testid="button-save-quote"
          >
            Save Draft
          </Button>
          <Button
            type="button"
            onClick={form.handleSubmit(handleSend)}
            disabled={isLoading}
            data-testid="button-send-quote"
          >
            Send Quote
          </Button>
        </div>
      </Form>
    </div>
  );
}
