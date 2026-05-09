import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  total: number;
  onPaymentComplete: (details: { paymentType: string; cashReceived?: number; changeAmount?: number }) => void;
}

export function PaymentModal({ open, onOpenChange, total, onPaymentComplete }: PaymentModalProps) {
  const [paymentType, setPaymentType] = useState("Cash");
  const [cashReceived, setCashReceived] = useState("");

  const cash = parseFloat(cashReceived) || 0;
  const change = Math.max(0, cash - total);
  
  const isValid = paymentType !== "Cash" || cash >= total;

  const handleComplete = () => {
    if (!isValid) return;
    onPaymentComplete({
      paymentType,
      cashReceived: paymentType === "Cash" ? cash : undefined,
      changeAmount: paymentType === "Cash" ? change : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Complete Payment</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-6">
          <div className="flex justify-between items-center bg-primary/5 p-4 rounded-lg border border-primary/20">
            <span className="font-semibold text-lg">Total Due:</span>
            <span className="text-2xl font-bold text-primary">₹{total.toFixed(2)}</span>
          </div>

          <div className="space-y-3">
            <Label>Payment Method</Label>
            <RadioGroup value={paymentType} onValueChange={setPaymentType} className="grid grid-cols-3 gap-3">
              {["Cash", "Card", "Online"].map(type => (
                <div key={type}>
                  <RadioGroupItem value={type} id={`pay-${type}`} className="peer sr-only" />
                  <Label
                    htmlFor={`pay-${type}`}
                    className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-3 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer font-medium"
                  >
                    {type}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {paymentType === "Cash" && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
              <div className="space-y-2">
                <Label>Cash Received (₹)</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={cashReceived} 
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="text-lg"
                />
              </div>
              <div className="flex justify-between items-center py-2 border-t">
                <span className="font-medium text-muted-foreground">Change:</span>
                <span className={`text-xl font-bold ${change > 0 ? "text-green-600" : ""}`}>
                  ₹{change.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleComplete} disabled={!isValid} className="w-full sm:w-auto">
            Confirm Payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
