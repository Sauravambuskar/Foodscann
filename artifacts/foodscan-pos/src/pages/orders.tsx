import { useListOrders } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Orders() {
  const { data: orders } = useListOrders();

  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        {orders?.map(order => (
          <Card key={order.id}>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-lg">Order #{order.orderNumber}</div>
                <div className="text-sm text-muted-foreground">{order.orderType} • Token {order.tokenNumber}</div>
              </div>
              <div className="text-right">
                <div className="font-bold">₹{order.total.toFixed(2)}</div>
                <Badge>{order.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
