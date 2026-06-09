import { eq, and, lte, gte, desc, asc, sum, count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  products,
  ingredients,
  recipes,
  orders,
  orderItems,
  stockHistory,
  opnameLogs,
  notifications,
  InsertProduct,
  InsertIngredient,
  InsertRecipe,
  InsertOrder,
  InsertOrderItem,
  InsertStockHistory,
  InsertOpnameLog,
  InsertNotification,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ PRODUCTS (MENU) ============

export async function getProducts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).orderBy(asc(products.category), asc(products.name));
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function createProduct(data: InsertProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(products).values(data);
  return result[0];
}

export async function updateProduct(id: number, data: Partial<InsertProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .update(products)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(products.id, id));
}

export async function toggleProductAvailability(id: number, isAvailable: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .update(products)
    .set({ isAvailable, updatedAt: new Date() })
    .where(eq(products.id, id));
}

// ============ INGREDIENTS (INVENTORY) ============

export async function getIngredients() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(ingredients).orderBy(asc(ingredients.name));
}

export async function getIngredientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(ingredients).where(eq(ingredients.id, id)).limit(1);
  return result[0];
}

export async function createIngredient(data: InsertIngredient) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(ingredients).values(data);
  return result[0];
}

export async function updateIngredient(id: number, data: Partial<InsertIngredient>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db
    .update(ingredients)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(ingredients.id, id));
}

export async function getLowStockIngredients() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(ingredients)
    .where(lte(ingredients.currentStock, ingredients.reorderThreshold));
}

export async function getCriticalStockIngredients() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(ingredients)
    .where(lte(ingredients.currentStock, ingredients.criticalThreshold));
}

// ============ RECIPES ============

export async function getRecipesByProductId(productId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(recipes).where(eq(recipes.productId, productId));
}

export async function createRecipe(data: InsertRecipe) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(recipes).values(data);
}

export async function deleteRecipe(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(recipes).where(eq(recipes.id, id));
}

// ============ ORDERS ============

export async function createOrder(data: InsertOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(orders).values(data);
}

export async function getOrderById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result[0];
}

export async function getOrders(limit?: number, offset?: number) {
  const db = await getDb();
  if (!db) return [];
  if (limit) {
    if (offset) {
      return db.select().from(orders).orderBy(desc(orders.createdAt)).limit(limit).offset(offset);
    }
    return db.select().from(orders).orderBy(desc(orders.createdAt)).limit(limit);
  }
  return db.select().from(orders).orderBy(desc(orders.createdAt));
}

export async function updateOrderStatus(
  id: number,
  status: "pending" | "in-progress" | "completed" | "cancelled"
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const completedAt = status === "completed" ? new Date() : null;
  return db
    .update(orders)
    .set({ status, completedAt, updatedAt: new Date() })
    .where(eq(orders.id, id));
}

// ============ ORDER ITEMS ============

export async function createOrderItem(data: InsertOrderItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(orderItems).values(data);
}

export async function getOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

// ============ STOCK HISTORY ============

export async function recordStockMovement(data: InsertStockHistory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(stockHistory).values(data);
}

export async function getStockHistory(ingredientId?: number, limit?: number) {
  const db = await getDb();
  if (!db) return [];
  if (ingredientId) {
    if (limit) {
      return db
        .select()
        .from(stockHistory)
        .where(eq(stockHistory.ingredientId, ingredientId))
        .orderBy(desc(stockHistory.createdAt))
        .limit(limit);
    }
    return db
      .select()
      .from(stockHistory)
      .where(eq(stockHistory.ingredientId, ingredientId))
      .orderBy(desc(stockHistory.createdAt));
  }
  if (limit) {
    return db.select().from(stockHistory).orderBy(desc(stockHistory.createdAt)).limit(limit);
  }
  return db.select().from(stockHistory).orderBy(desc(stockHistory.createdAt));
}

// ============ STOCK OPNAME ============

export async function createOpnameLog(data: InsertOpnameLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(opnameLogs).values(data);
}

export async function getOpnameLogs(limit?: number, offset?: number) {
  const db = await getDb();
  if (!db) return [];
  if (limit) {
    if (offset) {
      return db.select().from(opnameLogs).orderBy(desc(opnameLogs.createdAt)).limit(limit).offset(offset);
    }
    return db.select().from(opnameLogs).orderBy(desc(opnameLogs.createdAt)).limit(limit);
  }
  return db.select().from(opnameLogs).orderBy(desc(opnameLogs.createdAt));
}

export async function getOpnameLogsByNumber(opnameNumber: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(opnameLogs).where(eq(opnameLogs.opnameNumber, opnameNumber));
}

// ============ NOTIFICATIONS ============

export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(notifications).values(data);
}

export async function getNotifications(limit?: number) {
  const db = await getDb();
  if (!db) return [];
  let query = db.select().from(notifications).orderBy(desc(notifications.createdAt));
  if (limit) {
    return query.limit(limit);
  }
  return query;
}

export async function markNotificationAsRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}

// ============ DASHBOARD QUERIES ============

export async function getDailySalesData(date: Date) {
  const db = await getDb();
  if (!db) return { totalRevenue: "0", orderCount: 0 };

  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  const result = await db
    .select({
      totalRevenue: sum(orders.finalAmount),
      orderCount: count(orders.id),
    })
    .from(orders)
    .where(
      and(
        gte(orders.completedAt, startOfDay),
        lte(orders.completedAt, endOfDay),
        eq(orders.status, "completed")
      )
    );

  return result[0] || { totalRevenue: "0", orderCount: 0 };
}

export async function getTopSellingItems(days: number = 7) {
  const db = await getDb();
  if (!db) return [];

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return db
    .select({
      productId: orderItems.productId,
      productName: products.name,
      totalQuantity: sum(orderItems.quantity),
      totalRevenue: sum(orderItems.subtotal),
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(
      and(gte(orders.createdAt, startDate), eq(orders.status, "completed"))
    )
    .groupBy(orderItems.productId)
    .orderBy(desc(sum(orderItems.quantity)))
    .limit(10);
}
