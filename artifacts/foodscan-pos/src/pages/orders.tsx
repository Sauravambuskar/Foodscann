import { useListOrders, useUpdateOrder } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ChevronRight } from "lucide-react";

const STATUS_FLOW: Record<string, string> = {
  pending: "preparing",
  preparing: "ready",
  ready: "completed",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Mark Preparing",
  preparing: "Mark Ready",
  ready: "Mark Completed",
};

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  preparing: "bg-blue-100 text-blue-800 border-blue-200",
  ready: "bg-green-100 text-green-800 border-green-200",
  completed: "bg-gray-100 text-gray-700 border-gray-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

export default function Orders() {
  const { data: orders, isLoading } = useListOrders();
  const updateOrder = useUpdateOrder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleAdvanceStatus = (orderId: number, currentStatus: string) => {
    const nextStatus = STATUS_FLOW[currentStatus];
    if (!nextStatus) return;

    updateOrder.mutate(
      { id: orderId, data: { status: nextStatus } },
      {
        onSuccess: () => {
          toast({ title: `Order marked as ${nextStatus}` });
          queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
          queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
        },
      }
    );
  };

  const handleCancel = (orderId: number) => {
    if (!confirm("Cancel this order?")) return;
    updateOrder.mutate(
      { id: orderId, data: { status: "cancelled" } },
      {
        onSuccess: () => {
          toast({ title: "Order cancelled" });
          queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
          queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
        },
      }
    );
  };

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading orders...</div>;
  }

  const activeOrders = orders?.filter(o => !["completed", "cancelled"].includes(o.status)) ?? [];
  const pastOrders = orders?.filter(o => ["completed", "cancelled"].includes(o.status)) ?? [];

  return (
    <div className="space-y-6">
      {activeOrders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Active Orders</h2>
          {activeOrders.map(order => (
            <Card key={order.id} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="flex items-center gap-4 p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-lg">Order #{order.orderNumber}</span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_COLOR[order.status] ?? ""}`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">
                      {order.orderType === "dine-in" ? `Dine-In${order.tableName ? ` · ${order.tableName}` : ""}` : "Takeaway"}
                      {" · "}Token {order.tokenNumber}
                      {" · "}{new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-lg">₹{order.total.toFixed(2)}</div>
                  </div>
                </div>
                {order.status !== "completed" && order.status !== "cancelled" && (
                  <div className="flex gap-2 px-4 pb-4">
                    {STATUS_FLOW[order.status] && (
                      <Button
                        size="sm"
                        className="flex-1 gap-1"
                        onClick={() => handleAdvanceStatus(order.id, order.status)}
                        disabled={updateOrder.isPending}
                      >
                        {STATUS_LABEL[order.status]}
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => handleCancel(order.id)}
                      disabled={updateOrder.isPending}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeOrders.length === 0 && (
        <div className="text-center py-10 text-muted-foreground border rounded-lg bg-white">
          No active orders right now
        </div>
      )}

      {pastOrders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-muted-foreground">Past Orders</h2>
          {pastOrders.map(order => (
            <Card key={order.id} className="opacity-70">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Order #{order.orderNumber}</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_COLOR[order.status] ?? ""}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {order.orderType === "dine-in" ? `Dine-In${order.tableName ? ` · ${order.tableName}` : ""}` : "Takeaway"}
                    {" · "}Token {order.tokenNumber}
                  </div>
                </div>
                <div className="font-bold">₹{order.total.toFixed(2)}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
