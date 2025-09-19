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
  clientId: z.string().min(1, "Client is required"),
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
      clientId: quote?.clientId || "",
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
    const quoteData = {
      ...formData,
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      total: total.toString(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
    };
    onSave(quoteData, lineItems);
  };

  const handleSend = (formData: QuoteFormData) => {
    const quoteData = {
      ...formData,
      subtotal: subtotal.toString(),
      taxAmount: taxAmount.toString(),
      total: total.toString(),
      validUntil: formData.validUntil ? new Date(formData.validUntil) : undefined,
    };
    onSend(quoteData, lineItems);
  };

  return (
    <div className="p-6 space-y-8">
      <Form {...form}>
        {/* Company & Client Information */}
        <div className="grid grid-cols-2 gap-8">
          {/* Company Info */}
          <Card>
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Company Name</Label>
                <Input 
                  value={company?.name || ""} 
                  disabled 
                  data-testid="input-company-name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Email</Label>
                  <Input 
                    value={company?.email || ""} 
                    disabled 
                    data-testid="input-company-email"
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input 
                    value={company?.phone || ""} 
                    disabled 
                    data-testid="input-company-phone"
                  />
                </div>
              </div>
              <div>
                <Label>Address</Label>
                <Textarea 
                  value={company?.address || ""} 
                  disabled 
                  rows={3}
                  data-testid="textarea-company-address"
                />
              </div>
            </CardContent>
          </Card>

          {/* Client Info */}
          <Card>
            <CardHeader>
              <CardTitle>Client Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-client">
                          <SelectValue placeholder="Select a client" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clients.map((client: Client) => (
                          <SelectItem key={client.id} value={client.id}>
                            {client.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {form.watch("clientId") && (
                <>
                  {(() => {
                    const selectedClient = clients.find((c: Client) => c.id === form.watch("clientId"));
                    return selectedClient ? (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Email</Label>
                            <Input 
                              value={selectedClient.email || ""} 
                              disabled 
                              data-testid="input-client-email"
                            />
                          </div>
                          <div>
                            <Label>Phone</Label>
                            <Input 
                              value={selectedClient.phone || ""} 
                              disabled 
                              data-testid="input-client-phone"
                            />
                          </div>
                        </div>
                        <div>
                          <Label>Address</Label>
                          <Textarea 
                            value={selectedClient.address || ""} 
                            disabled 
                            rows={3}
                            data-testid="textarea-client-address"
                          />
                        </div>
                      </>
                    ) : null;
                  })()}
                </>
              )}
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
