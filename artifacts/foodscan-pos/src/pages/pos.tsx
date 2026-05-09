import { useState } from "react";
import { useListCategories, useListMenuItems, useCreateOrder, useUpdateOrder, useListTables } from "@workspace/api-client-react";
import { Search, Bell, Menu as MenuIcon, Plus, Minus, X, Info, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";

import { ItemDetailModal } from "@/components/item-detail-modal";
import { PaymentModal } from "@/components/payment-modal";
import { ReceiptModal } from "@/components/receipt-modal";

type CartItem = {
  id: string;
  menuItemId: number;
  name: string;
  price: number;
  quantity: number;
  image?: string | null;
  variant?: string;
  specialInstructions?: string;
};

export default function POS() {
  const [activeCategory, setActiveCategory] = useState<number | undefined>();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState("dine-in");
  const [tokenNo, setTokenNo] = useState("");
  const [selectedTable, setSelectedTable] = useState<string>("");
  
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<any | null>(null);
  
  const { data: categories } = useListCategories();
  const { data: menuItems } = useListMenuItems({ categoryId: activeCategory, search: search || undefined });
  const { data: tables } = useListTables();
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleItemClick = (item: any) => {
    setSelectedItem(item);
    setIsItemModalOpen(true);
  };

  const handleAddToCart = (item: any, quantity: number, variant?: string, addons?: any[], specialInstructions?: string) => {
    setCart(prev => {
      let price = item.price;
      if (variant) {
        try {
          const variantsList = JSON.parse(item.variants || "[]");
          const v = variantsList.find((x: any) => x.name === variant);
          if (v) price = v.price;
        } catch (e) {}
      }

      const existingIndex = prev.findIndex(i => 
        i.menuItemId === item.id && 
        i.variant === variant && 
        i.specialInstructions === specialInstructions
      );

      if (existingIndex >= 0) {
        const newCart = [...prev];
        newCart[existingIndex].quantity += quantity;
        return newCart;
      }
      
      return [...prev, { 
        id: Math.random().toString(), 
        menuItemId: item.id, 
        name: item.name, 
        price, 
        quantity, 
        image: item.imageUrl,
        variant,
        specialInstructions
      }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQ = item.quantity + delta;
        return newQ > 0 ? { ...item, quantity: newQ } : item;
      }
      return item;
    }).filter(i => i.quantity > 0));
  };

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const discount = 0;
  const total = subtotal - discount;

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    createOrder.mutate({
      data: {
        orderType,
        tableId: selectedTable ? parseInt(selectedTable) : undefined,
        items: cart.map(c => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          unitPrice: c.price,
          variant: c.variant,
          specialInstructions: c.specialInstructions
        }))
      }
    }, {
      onSuccess: (order) => {
        setCurrentOrder(order);
        setIsPaymentModalOpen(true);
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
      }
    });
  };

  const handlePaymentComplete = (paymentDetails: any) => {
    if (!currentOrder) return;
    
    updateOrder.mutate({
      id: currentOrder.id,
      data: {
        status: "completed",
        ...paymentDetails
      }
    }, {
      onSuccess: (updatedOrder) => {
        setCurrentOrder(updatedOrder);
        setIsPaymentModalOpen(false);
        setIsReceiptModalOpen(true);
        setCart([]);
        setTokenNo("");
        setSelectedTable("");
        toast({ title: "Order completed successfully!" });
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
      }
    });
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-gray-50">
      {/* Left Panel (75%) */}
      <div className="flex-1 flex flex-col min-w-0 border-r">
        {/* Header */}
        <header className="h-16 bg-white border-b px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <MenuIcon className="h-6 w-6 text-gray-500" />
            <span className="font-bold text-xl text-primary tracking-tight">FoodScan</span>
          </div>
          <div className="flex-1 max-w-md mx-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by Menu Item" 
                className="pl-9 bg-gray-100 border-transparent focus-visible:ring-primary rounded-full"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium leading-none">Farha Israt</p>
                <p className="text-xs text-muted-foreground">Admin</p>
              </div>
              <Avatar>
                <AvatarFallback>FI</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Categories */}
        <div className="bg-white border-b px-4 py-3 shrink-0">
          <ScrollArea className="w-full whitespace-nowrap">
            <div className="flex w-max space-x-2">
              <Button
                variant={activeCategory === undefined ? "default" : "outline"}
                className={`rounded-full px-6 ${activeCategory === undefined ? "bg-primary text-primary-foreground" : "bg-white"}`}
                onClick={() => setActiveCategory(undefined)}
              >
                All Items
              </Button>
              {categories?.filter(cat => cat.name !== "All Items").map(cat => (
                <Button
                  key={cat.id}
                  variant={activeCategory === cat.id ? "default" : "outline"}
                  className={`rounded-full px-6 ${activeCategory === cat.id ? "bg-primary text-primary-foreground" : "bg-white"}`}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  {cat.name}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Menu Grid */}
        <div className="flex-1 p-4 overflow-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {menuItems?.map(item => (
              <Card key={item.id} className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow group flex flex-col">
                <div className="aspect-[4/3] bg-gray-100 relative">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                  )}
                </div>
                <CardContent className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-sm line-clamp-2" title={item.name}>{item.name}</h3>
                  </div>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="font-bold text-primary">₹{item.price.toFixed(2)}</span>
                    <Button size="sm" onClick={(e) => { e.stopPropagation(); handleItemClick(item); }} className="rounded-full h-8 px-3 text-xs bg-blue-50 text-primary hover:bg-primary hover:text-white">
                      <Plus className="h-3 w-3 mr-1" /> Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel (Cart - 25%) */}
      <div className="w-96 bg-white flex flex-col shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.05)] z-10 shrink-0">
        <div className="p-4 border-b space-y-4 shrink-0">
          <div className="flex items-center gap-2">
            <select className="flex-1 h-10 px-3 py-2 border rounded-md text-sm bg-gray-50 outline-none focus:ring-2 focus:ring-primary/20">
              <option>Walking Customer</option>
            </select>
            <Button size="icon" variant="outline" className="shrink-0"><Plus className="h-4 w-4" /></Button>
          </div>
          
          <div className="flex gap-4">
            <div className="flex-1">
              <Label className="text-xs text-muted-foreground mb-1.5 block">Token No</Label>
              <Input value={tokenNo} onChange={e => setTokenNo(e.target.value)} placeholder="00" className="h-10 text-center font-bold" />
            </div>
          </div>

          <RadioGroup value={orderType} onValueChange={setOrderType} className="grid grid-cols-2 gap-2">
            <div>
              <RadioGroupItem value="dine-in" id="dine-in" className="peer sr-only" />
              <Label htmlFor="dine-in" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer">
                Dine-In
              </Label>
            </div>
            <div>
              <RadioGroupItem value="takeaway" id="takeaway" className="peer sr-only" />
              <Label htmlFor="takeaway" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 cursor-pointer">
                Takeaway
              </Label>
            </div>
          </RadioGroup>

          {orderType === "dine-in" && (
            <div className="animate-in fade-in slide-in-from-top-2">
              <Label className="text-xs text-muted-foreground mb-1.5 block">Select Table</Label>
              <select 
                value={selectedTable}
                onChange={e => setSelectedTable(e.target.value)}
                className="w-full h-10 px-3 py-2 border rounded-md text-sm bg-white outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select Table...</option>
                {tables?.filter(t => t.status === "available").map(t => (
                  <option key={t.id} value={t.id}>{t.name} (Cap: {t.capacity})</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto bg-gray-50/50">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-4">
              <ShoppingCart className="h-12 w-12 opacity-20" />
              <p>No items in cart</p>
            </div>
          ) : (
            <div className="divide-y">
              {cart.map(item => (
                <div key={item.id} className="p-3 bg-white flex gap-3 group">
                  <div className="w-12 h-12 bg-gray-100 rounded flex-shrink-0 overflow-hidden">
                    {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-sm font-medium leading-tight truncate">{item.name}</h4>
                        {item.variant && <p className="text-xs text-muted-foreground">{item.variant}</p>}
                        {item.specialInstructions && <p className="text-xs text-muted-foreground italic truncate">Note: {item.specialInstructions}</p>}
                      </div>
                      <button onClick={() => updateQuantity(item.id, -item.quantity)} className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-bold text-sm">₹{(item.price * item.quantity).toFixed(2)}</span>
                      <div className="flex items-center gap-2 bg-gray-50 border rounded-md px-1 py-0.5">
                        <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-gray-200 rounded text-muted-foreground"><Minus className="h-3 w-3" /></button>
                        <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-gray-200 rounded text-primary"><Plus className="h-3 w-3" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border-t p-4 shrink-0 shadow-[0_-4px_15px_-3px_rgba(0,0,0,0.05)]">
          <div className="space-y-2 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Sub Total</span>
              <span className="font-medium">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Discount</span>
              <span className="font-medium text-green-600">-₹{discount.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-end">
              <span className="font-bold text-base">Total</span>
              <span className="font-bold text-2xl text-primary">₹{total.toFixed(2)}</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="w-full text-destructive border-destructive/20 hover:bg-destructive/10" onClick={() => setCart([])} disabled={cart.length === 0}>
              Clear
            </Button>
            <Button className="w-full" onClick={handlePlaceOrder} disabled={cart.length === 0 || createOrder.isPending || (orderType === 'dine-in' && !selectedTable)}>
              {createOrder.isPending ? "Placing..." : "Place Order"}
            </Button>
          </div>
        </div>
      </div>

      <ItemDetailModal 
        open={isItemModalOpen} 
        onOpenChange={setIsItemModalOpen} 
        item={selectedItem} 
        onAddToCart={handleAddToCart} 
      />

      <PaymentModal 
        open={isPaymentModalOpen} 
        onOpenChange={setIsPaymentModalOpen} 
        total={total} 
        onPaymentComplete={handlePaymentComplete} 
      />

      <ReceiptModal 
        open={isReceiptModalOpen} 
        onOpenChange={setIsReceiptModalOpen} 
        order={currentOrder} 
      />
    </div>
  );
}
