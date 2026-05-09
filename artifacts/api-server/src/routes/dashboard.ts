import { Router, type IRouter } from "express";
import { eq, sql, desc, and, gte } from "drizzle-orm";
import { db, ordersTable, diningTablesTable, orderItemsTable, menuItemsTable, categoriesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [todayStats] = await db
    .select({
      revenue: sql<number>`coalesce(sum(case when status = 'completed' then total else 0 end), 0)`,
      orderCount: sql<number>`count(*)`,
      dineInCount: sql<number>`count(case when order_type = 'dine-in' then 1 end)`,
      takeawayCount: sql<number>`count(case when order_type = 'takeaway' then 1 end)`,
    })
    .from(ordersTable)
    .where(gte(ordersTable.createdAt, todayStart));

  const [activeStats] = await db
    .select({ count: sql<number>`count(*)` })
    .from(ordersTable)
    .where(
      and(
        eq(ordersTable.status, "active")
      )
    );

  const [tableStats] = await db
    .select({
      total: sql<number>`count(*)`,
      available: sql<number>`count(case when status = 'available' then 1 end)`,
    })
    .from(diningTablesTable);

  const todayRevenue = Number(todayStats?.revenue ?? 0);
  const todayOrders = Number(todayStats?.orderCount ?? 0);
  const avgOrderValue = todayOrders > 0 ? todayRevenue / todayOrders : 0;

  res.json({
    todayRevenue,
    todayOrders,
    activeOrders: Number(activeStats?.count ?? 0),
    availableTables: Number(tableStats?.available ?? 0),
    totalTables: Number(tableStats?.total ?? 0),
    averageOrderValue: avgOrderValue,
    dineInCount: Number(todayStats?.dineInCount ?? 0),
    takeawayCount: Number(todayStats?.takeawayCount ?? 0),
  });
});

router.get("/dashboard/recent-orders", async (req, res): Promise<void> => {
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
    .orderBy(desc(ordersTable.createdAt))
    .limit(10);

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

export default router;
