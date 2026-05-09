import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, diningTablesTable } from "@workspace/db";
import {
  CreateTableBody,
  UpdateTableParams,
  UpdateTableBody,
  DeleteTableParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tables", async (req, res): Promise<void> => {
  const tables = await db
    .select()
    .from(diningTablesTable)
    .orderBy(diningTablesTable.name);
  res.json(tables);
});

router.post("/tables", async (req, res): Promise<void> => {
  const parsed = CreateTableBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [table] = await db
    .insert(diningTablesTable)
    .values(parsed.data)
    .returning();
  res.status(201).json(table);
});

router.patch("/tables/:id", async (req, res): Promise<void> => {
  const params = UpdateTableParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTableBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [table] = await db
    .update(diningTablesTable)
    .set(parsed.data)
    .where(eq(diningTablesTable.id, params.data.id))
    .returning();
  if (!table) {
    res.status(404).json({ error: "Table not found" });
    return;
  }
  res.json(table);
});

router.delete("/tables/:id", async (req, res): Promise<void> => {
  const params = DeleteTableParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(diningTablesTable)
    .where(eq(diningTablesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Table not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
