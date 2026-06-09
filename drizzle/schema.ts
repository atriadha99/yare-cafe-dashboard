import { decimal, int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, index, foreignKey } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Products table - Menu items available at the cafe
 */
export const products = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    price: decimal("price", { precision: 10, scale: 2 }).notNull(),
    category: varchar("category", { length: 100 }).notNull(), // Coffee, Non-Coffee, Food
    imageUrl: text("imageUrl"),
    isAvailable: boolean("isAvailable").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    categoryIdx: index("category_idx").on(table.category),
  })
);

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Ingredients table - Raw materials stored in warehouse
 */
export const ingredients = mysqlTable(
  "ingredients",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    unit: varchar("unit", { length: 50 }).notNull(), // gr, ml, pcs, etc
    currentStock: decimal("currentStock", { precision: 12, scale: 2 }).notNull().default("0"),
    reorderThreshold: decimal("reorderThreshold", { precision: 12, scale: 2 }).notNull(),
    criticalThreshold: decimal("criticalThreshold", { precision: 12, scale: 2 }).notNull(),
    vendor: varchar("vendor", { length: 255 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  }
);

export type Ingredient = typeof ingredients.$inferSelect;
export type InsertIngredient = typeof ingredients.$inferInsert;

/**
 * Recipes table - Links products to ingredients with quantities
 */
export const recipes = mysqlTable(
  "recipes",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("productId").notNull(),
    ingredientId: int("ingredientId").notNull(),
    quantity: decimal("quantity", { precision: 12, scale: 3 }).notNull(), // Amount of ingredient per product
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    productIdx: index("recipe_product_idx").on(table.productId),
    ingredientIdx: index("recipe_ingredient_idx").on(table.ingredientId),
  })
);

export type Recipe = typeof recipes.$inferSelect;
export type InsertRecipe = typeof recipes.$inferInsert;

/**
 * Orders table - Customer orders
 */
export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    orderNumber: varchar("orderNumber", { length: 50 }).notNull().unique(),
    totalAmount: decimal("totalAmount", { precision: 10, scale: 2 }).notNull(),
    discountAmount: decimal("discountAmount", { precision: 10, scale: 2 }).default("0"),
    finalAmount: decimal("finalAmount", { precision: 10, scale: 2 }).notNull(),
    status: mysqlEnum("status", ["pending", "in-progress", "completed", "cancelled"]).default("pending").notNull(),
    notes: text("notes"),
    createdBy: int("createdBy").notNull(), // User ID of cashier who created order
    completedAt: timestamp("completedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    statusIdx: index("order_status_idx").on(table.status),
    createdByIdx: index("order_createdBy_idx").on(table.createdBy),
    createdAtIdx: index("order_createdAt_idx").on(table.createdAt),
  })
);

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/**
 * OrderItems table - Individual items in an order
 */
export const orderItems = mysqlTable(
  "orderItems",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("orderId").notNull(),
    productId: int("productId").notNull(),
    quantity: int("quantity").notNull(),
    unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
    subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    orderIdx: index("orderItem_order_idx").on(table.orderId),
    productIdx: index("orderItem_product_idx").on(table.productId),
  })
);

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

/**
 * StockHistory table - Log of all stock movements
 */
export const stockHistory = mysqlTable(
  "stockHistory",
  {
    id: int("id").autoincrement().primaryKey(),
    ingredientId: int("ingredientId").notNull(),
    movementType: mysqlEnum("movementType", ["inbound", "outbound", "adjustment", "opname", "damage"]).notNull(),
    quantity: decimal("quantity", { precision: 12, scale: 3 }).notNull(),
    reference: varchar("reference", { length: 255 }), // Order ID, Opname ID, etc
    notes: text("notes"),
    createdBy: int("createdBy"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    ingredientIdx: index("stockHistory_ingredient_idx").on(table.ingredientId),
    movementIdx: index("stockHistory_movement_idx").on(table.movementType),
    createdAtIdx: index("stockHistory_createdAt_idx").on(table.createdAt),
  })
);

export type StockHistory = typeof stockHistory.$inferSelect;
export type InsertStockHistory = typeof stockHistory.$inferInsert;

/**
 * OpnameLogs table - Stock opname (physical count) records
 */
export const opnameLogs = mysqlTable(
  "opnameLogs",
  {
    id: int("id").autoincrement().primaryKey(),
    opnameNumber: varchar("opnameNumber", { length: 50 }).notNull().unique(),
    ingredientId: int("ingredientId").notNull(),
    systemStock: decimal("systemStock", { precision: 12, scale: 3 }).notNull(),
    physicalStock: decimal("physicalStock", { precision: 12, scale: 3 }).notNull(),
    discrepancy: decimal("discrepancy", { precision: 12, scale: 3 }).notNull(), // physicalStock - systemStock
    discrepancyPercentage: decimal("discrepancyPercentage", { precision: 5, scale: 2 }).notNull(),
    notes: text("notes"),
    createdBy: int("createdBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    ingredientIdx: index("opname_ingredient_idx").on(table.ingredientId),
    opnameNumberIdx: index("opname_number_idx").on(table.opnameNumber),
    createdAtIdx: index("opname_createdAt_idx").on(table.createdAt),
  })
);

export type OpnameLog = typeof opnameLogs.$inferSelect;
export type InsertOpnameLog = typeof opnameLogs.$inferInsert;

/**
 * Notifications table - Track sent notifications
 */
export const notifications = mysqlTable(
  "notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    type: mysqlEnum("type", ["low-stock", "critical-stock", "opname-discrepancy", "order-completed"]).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content"),
    reference: varchar("reference", { length: 255 }), // Ingredient ID, Opname ID, etc
    isRead: boolean("isRead").default(false),
    sentToOwner: boolean("sentToOwner").default(false),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    typeIdx: index("notification_type_idx").on(table.type),
    createdAtIdx: index("notification_createdAt_idx").on(table.createdAt),
  })
);

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// Relations
export const productsRelations = relations(products, ({ many }) => ({
  recipes: many(recipes),
  orderItems: many(orderItems),
}));

export const ingredientsRelations = relations(ingredients, ({ many }) => ({
  recipes: many(recipes),
  stockHistory: many(stockHistory),
  opnameLogs: many(opnameLogs),
}));

export const recipesRelations = relations(recipes, ({ one }) => ({
  product: one(products, {
    fields: [recipes.productId],
    references: [products.id],
  }),
  ingredient: one(ingredients, {
    fields: [recipes.ingredientId],
    references: [ingredients.id],
  }),
}));

export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  createdByUser: one(users, {
    fields: [orders.createdBy],
    references: [users.id],
  }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const stockHistoryRelations = relations(stockHistory, ({ one }) => ({
  ingredient: one(ingredients, {
    fields: [stockHistory.ingredientId],
    references: [ingredients.id],
  }),
}));

export const opnameLogsRelations = relations(opnameLogs, ({ one }) => ({
  ingredient: one(ingredients, {
    fields: [opnameLogs.ingredientId],
    references: [ingredients.id],
  }),
  createdByUser: one(users, {
    fields: [opnameLogs.createdBy],
    references: [users.id],
  }),
}));