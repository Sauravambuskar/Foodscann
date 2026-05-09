import { Router, type IRouter } from "express";
import { eq, desc, sql, type SQL } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, menuItemsTable, diningTablesTable } from "@workspace/db";
import {
  ListOrdersQueryParams,
  CreateOrderBody,
  GetOrderParams,
  UpdateOrderParams,
  UpdateOrderBody,
  DeleteOrderParams,
  ListOrderItemsParams,
  AddOrderItemParams,
  AddOrderItemBody,
  UpdateOrderItemParams,
  UpdateOrderItemBody,
  RemoveOrderItemParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getOrderWithItems(id: number) {
  const [order] = await db
    .select({
      id: ordersTable.id,
      orderNumber: ordersTable.orderNumber,
      tokenNumber: ordersTable.tokenNumber,
      customerName: ordersTable.customerName,
      tableId: ordersTable.tableId,
      tableName: diningTablesTable.name,
      orderType: ordersTable.orderType,
      status: ordersTable.status,
      subtotal: ordersTable.subtotal,
      discount: ordersTable.discount,
      tax: ordersTable.tax,
      total: ordersTable.total,
      paymentType: ordersTable.paymentType,
      cashReceived: ordersTable.cashReceived,
      changeAmount: ordersTable.changeAmount,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
    })
    .from(ordersTable)
    .leftJoin(diningTablesTable, eq(ordersTable.tableId, diningTablesTable.id))
    .where(eq(ordersTable.id, id));

  if (!order) return null;

  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, id));

  return {
    ...order,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    tax: Number(order.tax),
    total: Number(order.total),
    cashReceived: order.cashReceived != null ? Number(order.cashReceived) : null,
    changeAmount: order.changeAmount != null ? Number(order.changeAmount) : null,
    items: items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
      taxAmount: Number(item.taxAmount),
    })),
  };
}

async function recalcOrderTotals(orderId: number, discount: number = 0) {
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, orderId));

  const subtotal = items.reduce((sum, item) => sum + Number(item.totalPrice), 0);
  const tax = items.reduce((sum, item) => sum + Number(item.taxAmount), 0);
  const total = subtotal - discount + tax;

  await db
    .update(ordersTable)
    .set({
      subtotal: String(subtotal),
      tax: String(tax),
      total: String(Math.max(0, total)),
    })
    .where(eq(ordersTable.id, orderId));
}

function generateOrderNumber(): string {
  const now = new Date();
  const d = now.getDate().toString().padStart(2, "0");
  const m = (now.getMonth() + 1).toString().padStart(2, "0");
  const y = now.getFullYear().toString().slice(-2);
  const rand = Math.floor(Math.random() * 900) + 100;
  return `${d}${m}${y}${rand}`;
}

router.get("/orders", async (req, res): Promise<void> => {
  const qp = ListOrdersQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const conditions: SQL[] = [];
  if (qp.data.status) {
    conditions.push(eq(ordersTable.status, qp.data.status));
  }

  const limit = qp.data.limit ?? 50;

  const orders = await db
    .select({
      id: ordersTable.id,
      orderNumber: ordersTable.orderNumber,
      tokenNumber: ordersTable.tokenNumber,
      customerName: ordersTable.customerName,
      tableId: ordersTable.tableId,
      tableName: diningTablesTable.name,
      orderType: ordersTable.orderType,
      status: ordersTable.status,
      subtotal: ordersTable.subtotal,
      discount: ordersTable.discount,
      tax: ordersTable.tax,
      total: ordersTable.total,
      paymentType: ordersTable.paymentType,
      cashReceived: ordersTable.cashReceived,
      changeAmount: ordersTable.changeAmount,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
    })
    .from(ordersTable)
    .leftJoin(diningTablesTable, eq(ordersTable.tableId, diningTablesTable.id))
    .where(conditions.length > 0 ? conditions[0] : undefined)
    .orderBy(desc(ordersTable.createdAt))
    .limit(limit);

  res.json(
    orders.map((o) => ({
      ...o,
      subtotal: Number(o.subtotal),
      discount: Number(o.discount),
      tax: Number(o.tax),
      total: Number(o.total),
      cashReceived: o.cashReceived != null ? Number(o.cashReceived) : null,
      changeAmount: o.changeAmount != null ? Number(o.changeAmount) : null,
      items: [],
    }))
  );
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const lastToken = await db
    .select({ maxToken: sql<number>`coalesce(max(token_number), 0)` })
    .from(ordersTable);
  const tokenNumber = (lastToken[0]?.maxToken ?? 0) + 1;

  const [order] = await db
    .insert(ordersTable)
    .values({
      orderNumber: generateOrderNumber(),
      tokenNumber,
      customerName: parsed.data.customerName,
      tableId: parsed.data.tableId,
      orderType: parsed.data.orderType,
      discount: parsed.data.discount != null ? String(parsed.data.discount) : "0",
      notes: parsed.data.notes,
    })
    .returning();

  if (parsed.data.items && parsed.data.items.length > 0) {
    for (const item of parsed.data.items) {
      const menuItem = await db
        .select()
        .from(menuItemsTable)
        .where(eq(menuItemsTable.id, item.menuItemId));

      const name = menuItem[0]?.name ?? "Unknown Item";
      const qty = item.quantity;
      const unitPrice = item.unitPrice;
      const totalPrice = qty * unitPrice;
      const taxRate = menuItem[0]?.taxRate != null ? Number(menuItem[0].taxRate) : 0;
      const taxAmount = item.taxAmount ?? (totalPrice * taxRate) / 100;

      await db.insert(orderItemsTable).values({
        orderId: order.id,
        menuItemId: item.menuItemId,
        menuItemName: name,
        quantity: qty,
        unitPrice: String(unitPrice),
        totalPrice: String(totalPrice),
        variant: item.variant,
        addons: item.addons,
        specialInstructions: item.specialInstructions,
        taxAmount: String(taxAmount),
      });
    }

    await recalcOrderTotals(order.id, Number(order.discount));
  }

  if (parsed.data.tableId) {
    await db
      .update(diningTablesTable)
      .set({ status: "occupied" })
      .where(eq(diningTablesTable.id, parsed.data.tableId));
  }

  const fullOrder = await getOrderWithItems(order.id);
  res.status(201).json(fullOrder);
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const order = await getOrderWithItems(params.data.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(order);
});

router.patch("/orders/:id", async (req, res): Promise<void> => {
  const params = UpdateOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.customerName != null) updateData.customerName = parsed.data.customerName;
  if (parsed.data.tableId !== undefined) updateData.tableId = parsed.data.tableId;
  if (parsed.data.orderType != null) updateData.orderType = parsed.data.orderType;
  if (parsed.data.status != null) updateData.status = parsed.data.status;
  if (parsed.data.discount != null) updateData.discount = String(parsed.data.discount);
  if (parsed.data.paymentType != null) updateData.paymentType = parsed.data.paymentType;
  if (parsed.data.cashReceived != null) updateData.cashReceived = String(parsed.data.cashReceived);
  if (parsed.data.changeAmount != null) updateData.changeAmount = String(parsed.data.changeAmount);
  if (parsed.data.notes != null) updateData.notes = parsed.data.notes;

  const [updated] = await db
    .update(ordersTable)
    .set(updateData)
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (parsed.data.discount != null) {
    await recalcOrderTotals(params.data.id, parsed.data.discount);
  }

  if (parsed.data.status === "completed" || parsed.data.status === "cancelled") {
    const [order] = await db
      .select({ tableId: ordersTable.tableId })
      .from(ordersTable)
      .where(eq(ordersTable.id, params.data.id));
    if (order?.tableId) {
      await db
        .update(diningTablesTable)
        .set({ status: "available" })
        .where(eq(diningTablesTable.id, order.tableId));
    }
  }

  const fullOrder = await getOrderWithItems(params.data.id);
  res.json(fullOrder);
});

router.delete("/orders/:id", async (req, res): Promise<void> => {
  const params = DeleteOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(orderItemsTable).where(eq(orderItemsTable.orderId, params.data.id));
  const [deleted] = await db
    .delete(ordersTable)
    .where(eq(ordersTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/orders/:id/items", async (req, res): Promise<void> => {
  const params = ListOrderItemsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.orderId, params.data.id));
  res.json(
    items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
      taxAmount: Number(item.taxAmount),
    }))
  );
});

router.post("/orders/:id/items", async (req, res): Promise<void> => {
  const params = AddOrderItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AddOrderItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [orderExists] = await db
    .select({ id: ordersTable.id, discount: ordersTable.discount })
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));
  if (!orderExists) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const menuItem = await db
    .select()
    .from(menuItemsTable)
    .where(eq(menuItemsTable.id, parsed.data.menuItemId));

  const name = menuItem[0]?.name ?? "Unknown Item";
  const qty = parsed.data.quantity;
  const unitPrice = parsed.data.unitPrice;
  const totalPrice = qty * unitPrice;
  const taxRate = menuItem[0]?.taxRate != null ? Number(menuItem[0].taxRate) : 0;
  const taxAmount = parsed.data.taxAmount ?? (totalPrice * taxRate) / 100;

  const [item] = await db
    .insert(orderItemsTable)
    .values({
      orderId: params.data.id,
      menuItemId: parsed.data.menuItemId,
      menuItemName: name,
      quantity: qty,
      unitPrice: String(unitPrice),
      totalPrice: String(totalPrice),
      variant: parsed.data.variant,
      addons: parsed.data.addons,
      specialInstructions: parsed.data.specialInstructions,
      taxAmount: String(taxAmount),
    })
    .returning();

  await recalcOrderTotals(params.data.id, Number(orderExists.discount));
  res.status(201).json({
    ...item,
    unitPrice: Number(item.unitPrice),
    totalPrice: Number(item.totalPrice),
    taxAmount: Number(item.taxAmount),
  });
});

router.patch("/orders/:id/items/:itemId", async (req, res): Promise<void> => {
  const params = UpdateOrderItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateOrderItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(orderItemsTable)
    .where(eq(orderItemsTable.id, params.data.itemId));
  if (!existing) {
    res.status(404).json({ error: "Order item not found" });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.quantity != null) {
    const newQty = parsed.data.quantity;
    const unitPrice = Number(existing.unitPrice);
    const newTotal = newQty * unitPrice;
    const taxRate = newTotal > 0 ? Number(existing.taxAmount) / Number(existing.totalPrice) : 0;
    updateData.quantity = newQty;
    updateData.totalPrice = String(newTotal);
    updateData.taxAmount = String(newTotal * taxRate);
  }
  if (parsed.data.variant !== undefined) updateData.variant = parsed.data.variant;
  if (parsed.data.addons !== undefined) updateData.addons = parsed.data.addons;
  if (parsed.data.specialInstructions !== undefined)
    updateData.specialInstructions = parsed.data.specialInstructions;

  const [item] = await db
    .update(orderItemsTable)
    .set(updateData)
    .where(eq(orderItemsTable.id, params.data.itemId))
    .returning();

  const [order] = await db
    .select({ discount: ordersTable.discount })
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));
  await recalcOrderTotals(params.data.id, Number(order?.discount ?? 0));

  res.json({
    ...item,
    unitPrice: Number(item.unitPrice),
    totalPrice: Number(item.totalPrice),
    taxAmount: Number(item.taxAmount),
  });
});

router.delete("/orders/:id/items/:itemId", async (req, res): Promise<void> => {
  const params = RemoveOrderItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(orderItemsTable)
    .where(eq(orderItemsTable.id, params.data.itemId))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Order item not found" });
    return;
  }

  const [order] = await db
    .select({ discount: ordersTable.discount })
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));
  await recalcOrderTotals(params.data.id, Number(order?.discount ?? 0));

  res.sendStatus(204);
});

export default router;
