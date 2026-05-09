import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Info, Plus, Minus, X } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ItemDetailModalProps {
  item: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddToCart: (item: any, quantity: number, variant?: string, addons?: any[], specialInstructions?: string) => void;
}

export function ItemDetailModal({ item, open, onOpenChange, onAddToCart }: ItemDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  
  // Reset state when a new item is selected
  useEffect(() => {
    if (item) {
      setQuantity(1);
      setSpecialInstructions("");
      // Parse variants if they exist
      try {
        const variants = item.variants ? JSON.parse(item.variants) : [];
        if (variants.length > 0) setSelectedVariant(variants[0].name);
        else setSelectedVariant("");
      } catch (e) {
        setSelectedVariant("");
      }
    }
  }, [item]);

  if (!item) return null;

  let variants = [];
  try {
    variants = item.variants ? JSON.parse(item.variants) : [];
  } catch (e) {}

  let addonsList = [];
  try {
    addonsList = item.addons ? JSON.parse(item.addons) : [];
  } catch (e) {}

  const handleAdd = () => {
    onAddToCart(item, quantity, selectedVariant, [], specialInstructions);
    onOpenChange(false);
  };

  const currentVariant = variants.find((v: any) => v.name === selectedVariant);
  const basePrice = currentVariant ? currentVariant.price : item.price;
  const totalPrice = basePrice * quantity;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-4 pb-0 flex flex-row items-center justify-between border-b">
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            Item Details
            <Info className="w-5 h-5 text-muted-foreground" />
          </DialogTitle>
          <DialogClose className="rounded-full w-8 h-8 flex items-center justify-center bg-gray-100 hover:bg-gray-200">
            <X className="w-4 h-4" />
          </DialogClose>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <div className="p-4 space-y-6">
            {/* Header info */}
            <div className="flex gap-4">
              <div className="w-24 h-24 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />}
              </div>
              <div>
                <h3 className="text-lg font-bold">{item.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{item.description}</p>
                <div className="font-bold text-primary text-lg mt-2">₹{item.price.toFixed(2)}</div>
              </div>
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between">
              <span className="font-semibold">Quantity</span>
              <div className="flex items-center gap-4 bg-gray-50 border rounded-full px-2 py-1">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-muted-foreground hover:text-primary"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-bold w-6 text-center">{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-8 h-8 rounded-full bg-primary text-white shadow-sm flex items-center justify-center hover:bg-primary/90"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sizes/Variants */}
            {variants.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold flex justify-between">
                  Size <span className="text-sm font-normal text-muted-foreground">Required</span>
                </h4>
                <RadioGroup value={selectedVariant} onValueChange={setSelectedVariant} className="space-y-2">
                  {variants.map((variant: any) => (
                    <div key={variant.name} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value={variant.name} id={`variant-${variant.name}`} />
                        <Label htmlFor={`variant-${variant.name}`}>{variant.name}</Label>
                      </div>
                      <span className="text-sm">₹{variant.price.toFixed(2)}</span>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}

            {/* Special Instructions */}
            <div className="space-y-3">
              <h4 className="font-semibold">Special Instructions</h4>
              <Textarea 
                placeholder="Add note (extra mayo, cheese, etc.)"
                value={specialInstructions}
                onChange={e => setSpecialInstructions(e.target.value)}
                className="resize-none h-20"
              />
            </div>
          </div>
        </ScrollArea>

        <div className="p-4 border-t bg-gray-50">
          <Button size="lg" className="w-full text-lg h-14" onClick={handleAdd}>
            Add to Cart - ₹{totalPrice.toFixed(2)}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
