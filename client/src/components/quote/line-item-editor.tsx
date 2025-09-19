import { useState } from "react";
import { Trash2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface LineItem {
  id?: string;
  description: string;
  details: string;
  quantity: string;
  unitPrice: string;
  total: string;
  unit: string;
  sortOrder: number;
}

interface LineItemEditorProps {
  lineItems: LineItem[];
  onChange: (lineItems: LineItem[]) => void;
}

export default function LineItemEditor({ lineItems, onChange }: LineItemEditorProps) {
  const updateLineItem = (index: number, field: keyof LineItem, value: string) => {
    const updatedItems = [...lineItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    
    // Auto-calculate total when quantity or unit price changes
    if (field === "quantity" || field === "unitPrice") {
      const quantity = parseFloat(field === "quantity" ? value : updatedItems[index].quantity) || 0;
      const unitPrice = parseFloat(field === "unitPrice" ? value : updatedItems[index].unitPrice) || 0;
      updatedItems[index].total = (quantity * unitPrice).toFixed(2);
    }
    
    onChange(updatedItems);
  };

  const duplicateLineItem = (index: number) => {
    const itemToDuplicate = { ...lineItems[index] };
    delete itemToDuplicate.id; // Remove ID so a new one will be generated
    itemToDuplicate.sortOrder = lineItems.length;
    onChange([...lineItems, itemToDuplicate]);
  };

  const deleteLineItem = (index: number) => {
    const updatedItems = lineItems.filter((_, i) => i !== index);
    onChange(updatedItems);
  };

  if (lineItems.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground" data-testid="empty-line-items">
        No line items added yet. Click "Add Line Item" to get started.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Headers */}
      <div className="grid grid-cols-12 gap-4 text-sm font-medium text-muted-foreground">
        <div className="col-span-4">Description</div>
        <div className="col-span-2">Quantity</div>
        <div className="col-span-2">Unit Price</div>
        <div className="col-span-2">Total</div>
        <div className="col-span-2">Actions</div>
      </div>

      {/* Line Items */}
      {lineItems.map((item, index) => (
        <div 
          key={index} 
          className="grid grid-cols-12 gap-4 p-4 bg-card rounded-lg border border-border"
          data-testid={`line-item-${index}`}
        >
          <div className="col-span-4 space-y-2">
            <Input
              placeholder="Item description"
              value={item.description}
              onChange={(e) => updateLineItem(index, "description", e.target.value)}
              data-testid={`input-description-${index}`}
            />
            <Textarea
              placeholder="Add detailed description..."
              value={item.details}
              onChange={(e) => updateLineItem(index, "details", e.target.value)}
              rows={2}
              className="text-xs resize-none"
              data-testid={`textarea-details-${index}`}
            />
          </div>
          
          <div className="col-span-2 space-y-2">
            <Input
              type="number"
              step="0.01"
              placeholder="0"
              value={item.quantity}
              onChange={(e) => updateLineItem(index, "quantity", e.target.value)}
              data-testid={`input-quantity-${index}`}
            />
            <Input
              placeholder="Unit (ea, sq ft, hrs)"
              value={item.unit}
              onChange={(e) => updateLineItem(index, "unit", e.target.value)}
              className="text-xs"
              data-testid={`input-unit-${index}`}
            />
          </div>
          
          <div className="col-span-2">
            <Input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={item.unitPrice}
              onChange={(e) => updateLineItem(index, "unitPrice", e.target.value)}
              data-testid={`input-unit-price-${index}`}
            />
          </div>
          
          <div className="col-span-2">
            <div className="text-lg font-semibold mt-2" data-testid={`text-line-total-${index}`}>
              ${parseFloat(item.total || "0").toFixed(2)}
            </div>
          </div>
          
          <div className="col-span-2">
            <div className="flex items-center space-x-2 mt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => duplicateLineItem(index)}
                data-testid={`button-duplicate-line-item-${index}`}
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => deleteLineItem(index)}
                className="text-destructive hover:text-destructive"
                data-testid={`button-delete-line-item-${index}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
