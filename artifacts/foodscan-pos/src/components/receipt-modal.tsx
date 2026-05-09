import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import type { Order } from "@workspace/api-client-react";

interface ReceiptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
}

export function ReceiptModal({ open, onOpenChange, order }: ReceiptModalProps) {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden bg-gray-100">
        <div className="p-4 flex justify-end bg-white border-b">
          <Button onClick={handlePrint} className="gap-2" size="sm">
            <Printer className="w-4 h-4" /> Print Receipt
          </Button>
        </div>
        
        <div className="p-6 bg-white mx-auto max-w-[350px] my-4 shadow-sm" id="printable-receipt">
          <div className="text-center space-y-1 mb-6">
            <h2 className="font-bold text-xl uppercase tracking-wider">FoodScan</h2>
            <p className="text-xs text-muted-foreground">QrCode Restaurant Menu Maker</p>
            <p className="text-xs text-muted-foreground">123 Food Street, Culinary Ave</p>
            <p className="text-xs text-muted-foreground">+1 234 567 8900</p>
          </div>

          <div className="flex justify-between text-xs border-b border-dashed border-gray-300 pb-3 mb-3">
            <div>
              <p>Order: #{order.orderNumber}</p>
              <p>Date: {new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="text-right">
              <p>Type: {order.orderType}</p>
              <p>Time: {new Date(order.createdAt).toLocaleTimeString()}</p>
            </div>
          </div>

          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="border-b border-dashed border-gray-300">
                <th className="text-left py-2 font-semibold">Qty</th>
                <th className="text-left py-2 font-semibold">Item</th>
                <th className="text-right py-2 font-semibold">Price</th>
              </tr>
            </thead>
            <tbody>
              {order.items?.map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="py-2">{item.quantity}</td>
                  <td className="py-2 pr-2">
                    <div className="font-medium">{item.menuItemName}</div>
                    {item.variant && <div className="text-xs text-muted-foreground">{item.variant}</div>}
                    {item.addons && <div className="text-xs text-muted-foreground">Addons: {item.addons}</div>}
                  </td>
                  <td className="py-2 text-right">₹{item.totalPrice.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-1.5 text-sm border-t border-dashed border-gray-300 pt-3 mb-4">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{order.subtotal.toFixed(2)}</span>
            </div>
            {order.tax > 0 && (
              <div className="flex justify-between">
                <span>Total Tax</span>
                <span>₹{order.tax.toFixed(2)}</span>
              </div>
            )}
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-₹{order.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg pt-1.5 border-t border-gray-200 mt-1.5">
              <span>Total</span>
              <span>₹{order.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-1 text-xs border-t border-dashed border-gray-300 pt-3 mb-6">
            <div className="flex justify-between">
              <span>Payment Type:</span>
              <span className="font-medium">{order.paymentType || "N/A"}</span>
            </div>
            {order.paymentType === "Cash" && (
              <>
                <div className="flex justify-between">
                  <span>Cash Received:</span>
                  <span>₹{order.cashReceived?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Change:</span>
                  <span>₹{order.changeAmount?.toFixed(2) || "0.00"}</span>
                </div>
              </>
            )}
          </div>

          <div className="text-center">
            <div className="inline-block border-2 border-black rounded-lg px-6 py-2 mb-4">
              <p className="text-xs font-semibold uppercase">Token No.</p>
              <p className="text-3xl font-black">{order.tokenNumber}</p>
            </div>
            <p className="font-bold uppercase tracking-widest text-sm">Thank You</p>
            <p className="text-xs text-muted-foreground">Please Come Again</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
