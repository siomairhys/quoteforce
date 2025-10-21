import { useState } from "react";
import { CheckCircle2, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PaymentModal } from "@/components/payment-modal";

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  feature: string;
  currentTier: string;
  requiredTier?: "premium" | "vip";
}

export function UpgradeModal({
  open,
  onClose,
  feature,
  currentTier,
  requiredTier = "premium",
}: UpgradeModalProps) {
  const [showPayment, setShowPayment] = useState(false);

  const handleUpgrade = () => {
    setShowPayment(true);
  };

  const getTierFeatures = (tier: "premium" | "vip") => {
    if (tier === "premium") {
      return [
        "Unlimited quotes",
        "Advanced templates",
        "Priority support",
        "Up to 5 users",
        "API access",
        "Custom branding",
      ];
    } else {
      return [
        "Everything in Premium",
        "Unlimited users",
        "Dedicated support",
        "Custom integrations",
        "Advanced analytics",
        "White-label solution",
      ];
    }
  };

  const getTierPrice = (tier: "premium" | "vip") => {
    return tier === "premium" ? "$29" : "$99";
  };

  const getTierAmount = (tier: "premium" | "vip") => {
    return tier === "premium" ? 29 : 99;
  };

  return (
    <>
      <Dialog open={open && !showPayment} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[500px]" data-testid="modal-upgrade">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-primary/10 rounded-full">
                  <Lock className="h-5 w-5 text-primary" />
                </div>
                <DialogTitle>Upgrade Required</DialogTitle>
              </div>
            </div>
            <DialogDescription>
              {feature} is not available on the {currentTier} plan. Upgrade to{" "}
              {requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1)} to unlock this feature.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 p-6 rounded-lg border border-primary/20">
              <div className="text-center mb-4">
                <h3 className="text-2xl font-bold">
                  {requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1)} Plan
                </h3>
                <div className="mt-2">
                  <span className="text-4xl font-bold">{getTierPrice(requiredTier)}</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
              </div>

              <ul className="space-y-2">
                {getTierFeatures(requiredTier).map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              data-testid="button-cancel-upgrade"
            >
              Maybe Later
            </Button>
            <Button
              onClick={handleUpgrade}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              data-testid="button-upgrade-now"
            >
              Upgrade Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PaymentModal
        open={showPayment}
        onClose={() => {
          setShowPayment(false);
          onClose();
        }}
        tier={requiredTier}
        amount={getTierAmount(requiredTier)}
      />
    </>
  );
}
