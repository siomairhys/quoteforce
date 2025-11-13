import { useState, useEffect } from "react";
import { CreditCard, Building2, CheckCircle2, AlertCircle, Info, Loader2, Key, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";

interface PaymentProcessorCardProps {
  processor: "stripe" | "quickbooks" | "paypal";
  enabled: boolean;
  available: boolean;
  onToggle: (enabled: boolean) => Promise<void>;
  onConnect?: () => Promise<void>;
  onDisconnect?: () => Promise<void>;
  onConfigureKeys?: () => void;
  warning?: string | null;
  hasKeys: boolean;
}

const PROCESSOR_CONFIG = {
  stripe: {
    name: "Stripe",
    icon: CreditCard,
    description: "Accept credit and debit card payments",
    helpText: "Stripe is already configured for subscription payments. Enable to allow clients to pay quotes via card.",
    setupHelpText: "Stripe requires API keys to be configured by your administrator. Contact support for assistance.",
    comingSoon: false,
    color: "bg-primary/10",
    iconColor: "text-primary",
  },
  quickbooks: {
    name: "QuickBooks",
    icon: Building2,
    description: "Accept credit card payments via QuickBooks",
    helpText: "QuickBooks Payments allows clients to pay with credit and debit cards through QuickBooks.",
    setupHelpText: "Connect your QuickBooks account to start accepting payments. You'll need QuickBooks Payments enabled in your QuickBooks account.",
    comingSoon: false,
    color: "bg-green-100",
    iconColor: "text-green-600",
  },
  paypal: {
    name: "PayPal",
    icon: Wallet,
    description: "Accept payments via PayPal",
    helpText: "PayPal allows clients to pay using their PayPal account, credit cards, or debit cards.",
    setupHelpText: "Enter your PayPal API credentials to enable PayPal payments. You'll need a PayPal Business account.",
    comingSoon: false,
    color: "bg-blue-100",
    iconColor: "text-blue-600",
  },
};

export function PaymentProcessorCard({
  processor,
  enabled,
  available,
  onToggle,
  onConnect,
  onDisconnect,
  onConfigureKeys,
  hasKeys,
  warning,
}: PaymentProcessorCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [localEnabled, setLocalEnabled] = useState(enabled);
  const [displayWarning, setDisplayWarning] = useState(warning);

  // Sync local state with props when they change
  useEffect(() => {
    setLocalEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    setDisplayWarning(warning);
  }, [warning]);

  const config = PROCESSOR_CONFIG[processor];
  const Icon = config.icon;

  const handleToggle = async (checked: boolean) => {
    setIsUpdating(true);
    setLocalEnabled(checked);
    setDisplayWarning(null);

    try {
      await onToggle(checked);
    } catch (error: any) {
      // Revert on error
      setLocalEnabled(!checked);
      setDisplayWarning(error.message || "Failed to update processor settings");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConnect = async () => {
    if (!onConnect) return;
    setIsUpdating(true);
    setDisplayWarning(null);

    try {
      await onConnect();
    } catch (error: any) {
      setDisplayWarning(error.message || "Failed to connect processor");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDisconnect = async () => {
    if (!onDisconnect) return;
    setIsUpdating(true);
    setDisplayWarning(null);

    try {
      await onDisconnect();
    } catch (error: any) {
      setDisplayWarning(error.message || "Failed to disconnect processor");
    } finally {
      setIsUpdating(false);
    }
  };

  const showSetupBadge = !available && !config.comingSoon;
  const showActiveBadge = available && localEnabled;
  const showComingSoonBadge = config.comingSoon;

  return (
    <Card className={`${!available || config.comingSoon ? "opacity-60" : ""}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`rounded-lg p-3 ${config.color}`}>
              <Icon className={`h-6 w-6 ${config.iconColor}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">{config.name}</CardTitle>
                {showActiveBadge && (
                  <Badge variant="default" className="bg-green-600 flex items-center gap-1" data-testid={`badge-${processor}-active`}>
                    <CheckCircle2 className="h-3 w-3" />
                    Active
                  </Badge>
                )}
                {showComingSoonBadge && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700" data-testid={`badge-${processor}-coming-soon`}>
                    Coming Soon
                  </Badge>
                )}
                {showSetupBadge && (
                  <Badge variant="secondary" className="text-muted-foreground" data-testid={`badge-${processor}-setup-required`}>
                    Setup Required
                  </Badge>
                )}
              </div>
              <CardDescription className="flex items-center gap-2 mt-1">
                {config.description}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="text-sm">{available ? config.helpText : config.setupHelpText}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      {displayWarning && (
        <div className="px-6 pb-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{displayWarning}</AlertDescription>
          </Alert>
        </div>
      )}

      <CardContent className="space-y-4">
        {!hasKeys && (
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">API Keys Required</p>
                <p className="text-sm text-yellow-700 mt-1">
                  {processor === "stripe" 
                    ? "Enter your Stripe API keys to enable credit card payments."
                    : processor === "quickbooks"
                    ? "Enter your QuickBooks OAuth credentials to enable QuickBooks payments."
                    : "Enter your PayPal API credentials to enable PayPal payments."}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          {onConfigureKeys && (
            <Button
              onClick={onConfigureKeys}
              variant={hasKeys ? "outline" : "default"}
              className="flex-1"
              data-testid={`button-configure-${processor}-keys`}
            >
              <Key className="mr-2 h-4 w-4" />
              {hasKeys ? "Update API Keys" : "Configure API Keys"}
            </Button>
          )}

          {processor === 'quickbooks' && onConnect && hasKeys && !available && (
            <Button
              onClick={handleConnect}
              disabled={isUpdating}
              variant="default"
              className="flex-1"
              data-testid="button-connect-quickbooks"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                "Connect QuickBooks"
              )}
            </Button>
          )}

          {processor === 'quickbooks' && onDisconnect && available && (
            <Button
              onClick={handleDisconnect}
              disabled={isUpdating}
              variant="outline"
              className="flex-1"
              data-testid="button-disconnect-quickbooks"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Disconnecting...
                </>
              ) : (
                "Disconnect QuickBooks"
              )}
            </Button>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t pt-6">
        <div className="text-sm font-medium">
          {localEnabled ? "Enabled" : "Disabled"}
        </div>
        <Switch
          checked={localEnabled}
          onCheckedChange={handleToggle}
          disabled={!available || isUpdating || config.comingSoon}
          data-testid={`switch-${processor}-enabled`}
        />
      </CardFooter>
    </Card>
  );
}
