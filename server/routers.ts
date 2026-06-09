import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import { notifyOwner } from "./_core/notification";
import { nanoid } from "nanoid";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ PRODUCTS (MENU) ============
  products: router({
    list: publicProcedure.query(() => db.getProducts()),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) =>
      db.getProductById(input.id)
    ),
    create: adminProcedure
      .input(
        z.object({
          name: z.string(),
          description: z.string().optional(),
          price: z.string(),
          category: z.string(),
          imageUrl: z.string().optional(),
        })
      )
      .mutation(({ input }) =>
        db.createProduct({
          name: input.name,
          description: input.description,
          price: input.price,
          category: input.category,
          imageUrl: input.imageUrl,
        })
      ),
    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          description: z.string().optional(),
          price: z.string().optional(),
          category: z.string().optional(),
          imageUrl: z.string().optional(),
        })
      )
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return db.updateProduct(id, data);
      }),
    toggleAvailability: adminProcedure
      .input(z.object({ id: z.number(), isAvailable: z.boolean() }))
      .mutation(({ input }) => db.toggleProductAvailability(input.id, input.isAvailable)),
  }),

  // ============ INGREDIENTS (INVENTORY) ============
  ingredients: router({
    list: adminProcedure.query(() => db.getIngredients()),
    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(({ input }) => db.getIngredientById(input.id)),
    create: adminProcedure
      .input(
        z.object({
          name: z.string(),
          unit: z.string(),
          reorderThreshold: z.string(),
          criticalThreshold: z.string(),
          vendor: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const ingredient = await db.createIngredient({
          name: input.name,
          unit: input.unit,
          currentStock: "0",
          reorderThreshold: input.reorderThreshold,
          criticalThreshold: input.criticalThreshold,
          vendor: input.vendor,
        });
        return ingredient;
      }),
    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          unit: z.string().optional(),
          reorderThreshold: z.string().optional(),
          criticalThreshold: z.string().optional(),
          vendor: z.string().optional(),
        })
      )
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return db.updateIngredient(id, data);
      }),
    recordInbound: adminProcedure
      .input(
        z.object({
          ingredientId: z.number(),
          quantity: z.string(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const ingredient = await db.getIngredientById(input.ingredientId);
        if (!ingredient) throw new TRPCError({ code: "NOT_FOUND" });

        const newStock = (parseFloat(ingredient.currentStock as any) + parseFloat(input.quantity)).toString();
        await db.updateIngredient(input.ingredientId, { currentStock: newStock });
        await db.recordStockMovement({
          ingredientId: input.ingredientId,
          movementType: "inbound",
          quantity: input.quantity,
          notes: input.notes,
          createdBy: ctx.user.id,
        });

        return { success: true };
      }),
    getLowStock: adminProcedure.query(() => db.getLowStockIngredients()),
    getCriticalStock: adminProcedure.query(() => db.getCriticalStockIngredients()),
  }),

  // ============ RECIPES ============
  recipes: router({
    getByProductId: adminProcedure
      .input(z.object({ productId: z.number() }))
      .query(({ input }) => db.getRecipesByProductId(input.productId)),
    create: adminProcedure
      .input(
        z.object({
          productId: z.number(),
          ingredientId: z.number(),
          quantity: z.string(),
        })
      )
      .mutation(({ input }) =>
        db.createRecipe({
          productId: input.productId,
          ingredientId: input.ingredientId,
          quantity: input.quantity,
        })
      ),
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => db.deleteRecipe(input.id)),
  }),

  // ============ ORDERS ============
  orders: router({
    list: protectedProcedure
      .input(
        z.object({
          limit: z.number().optional(),
          offset: z.number().optional(),
        })
      )
      .query(({ input }) => db.getOrders(input.limit, input.offset)),
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const order = await db.getOrderById(input.id);
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });
        const items = await db.getOrderItems(input.id);
        return { ...order, items };
      }),
    create: protectedProcedure
      .input(
        z.object({
          items: z.array(
            z.object({
              productId: z.number(),
              quantity: z.number(),
              unitPrice: z.string(),
            })
          ),
          discountAmount: z.string().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const orderNumber = `ORD-${Date.now()}-${nanoid(6)}`;
        let totalAmount = "0";

        for (const item of input.items) {
          totalAmount = (parseFloat(totalAmount) + parseFloat(item.unitPrice) * item.quantity).toString();
        }

        const discountAmount = input.discountAmount || "0";
        const finalAmount = (parseFloat(totalAmount) - parseFloat(discountAmount)).toString();

        const order = await db.createOrder({
          orderNumber,
          totalAmount,
          discountAmount,
          finalAmount,
          status: "pending",
          notes: input.notes,
          createdBy: ctx.user.id,
        });

        for (const item of input.items) {
          const subtotal = (parseFloat(item.unitPrice) * item.quantity).toString();
          await db.createOrderItem({
            orderId: (order as any)[0].insertId,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal,
          });
        }

        return { orderNumber, finalAmount };
      }),
    updateStatus: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["pending", "in-progress", "completed", "cancelled"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const order = await db.getOrderById(input.id);
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });

        // If completing order, deduct stock based on recipes
        if (input.status === "completed") {
          const items = await db.getOrderItems(input.id);
          for (const item of items) {
            const recipes = await db.getRecipesByProductId(item.productId);
            for (const recipe of recipes) {
              const ingredient = await db.getIngredientById(recipe.ingredientId);
              if (!ingredient) continue;

              const deductedQuantity = (parseFloat(recipe.quantity as any) * item.quantity).toString();
              const newStock = Math.max(
                0,
                parseFloat(ingredient.currentStock as any) - parseFloat(deductedQuantity)
              ).toString();

              await db.updateIngredient(recipe.ingredientId, { currentStock: newStock });
              await db.recordStockMovement({
                ingredientId: recipe.ingredientId,
                movementType: "outbound",
                quantity: deductedQuantity,
                reference: `Order ${order.orderNumber}`,
                createdBy: ctx.user.id,
              });

              // Check for low/critical stock alerts
              const updatedIngredient = await db.getIngredientById(recipe.ingredientId);
              if (updatedIngredient) {
                const currentStock = parseFloat(updatedIngredient.currentStock as any);
                const criticalThreshold = parseFloat(updatedIngredient.criticalThreshold as any);
                const reorderThreshold = parseFloat(updatedIngredient.reorderThreshold as any);

                if (currentStock <= criticalThreshold) {
                  await db.createNotification({
                    type: "critical-stock",
                    title: `Critical Stock Alert: ${updatedIngredient.name}`,
                    content: `${updatedIngredient.name} is at critical level (${currentStock} ${updatedIngredient.unit})`,
                    reference: `ingredient-${recipe.ingredientId}`,
                  });
                  await notifyOwner({
                    title: `🚨 Critical Stock Alert`,
                    content: `${updatedIngredient.name} is at critical level (${currentStock} ${updatedIngredient.unit}). Immediate reorder recommended.`,
                  });
                } else if (currentStock <= reorderThreshold) {
                  await db.createNotification({
                    type: "low-stock",
                    title: `Low Stock Alert: ${updatedIngredient.name}`,
                    content: `${updatedIngredient.name} is below reorder threshold (${currentStock} ${updatedIngredient.unit})`,
                    reference: `ingredient-${recipe.ingredientId}`,
                  });
                }
              }
            }
          }
        }

        await db.updateOrderStatus(input.id, input.status);
        return { success: true };
      }),
  }),

  // ============ STOCK OPNAME ============
  opname: router({
    list: adminProcedure
      .input(
        z.object({
          limit: z.number().optional(),
          offset: z.number().optional(),
        })
      )
      .query(({ input }) => db.getOpnameLogs(input.limit, input.offset)),
    record: adminProcedure
      .input(
        z.object({
          ingredientId: z.number(),
          physicalStock: z.string(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const ingredient = await db.getIngredientById(input.ingredientId);
        if (!ingredient) throw new TRPCError({ code: "NOT_FOUND" });

        const systemStock = ingredient.currentStock as any;
        const physicalStock = input.physicalStock;
        const discrepancy = (parseFloat(physicalStock) - parseFloat(systemStock)).toString();
        const discrepancyPercentage = (
          (parseFloat(discrepancy) / parseFloat(systemStock)) *
          100
        ).toString();

        const opnameNumber = `OPNAME-${Date.now()}-${nanoid(6)}`;
        await db.createOpnameLog({
          opnameNumber,
          ingredientId: input.ingredientId,
          systemStock,
          physicalStock,
          discrepancy,
          discrepancyPercentage,
          notes: input.notes,
          createdBy: ctx.user.id,
        });

        // Update ingredient stock to physical count
        await db.updateIngredient(input.ingredientId, { currentStock: physicalStock });
        await db.recordStockMovement({
          ingredientId: input.ingredientId,
          movementType: "opname",
          quantity: discrepancy,
          reference: opnameNumber,
          notes: `Stock opname adjustment: ${input.notes || ""}`,
          createdBy: ctx.user.id,
        });

        // Alert if discrepancy exceeds threshold (5%)
        const discrepancyPercent = Math.abs(parseFloat(discrepancyPercentage));
        if (discrepancyPercent > 5) {
          await db.createNotification({
            type: "opname-discrepancy",
            title: `Stock Opname Discrepancy: ${ingredient.name}`,
            content: `Discrepancy of ${discrepancyPercent.toFixed(2)}% detected (System: ${systemStock} ${ingredient.unit}, Physical: ${physicalStock} ${ingredient.unit})`,
            reference: opnameNumber,
          });
          await notifyOwner({
            title: `📊 Stock Opname Discrepancy Alert`,
            content: `${ingredient.name} has a ${discrepancyPercent.toFixed(2)}% discrepancy. System: ${systemStock} ${ingredient.unit}, Physical: ${physicalStock} ${ingredient.unit}`,
          });
        }

        return { opnameNumber, discrepancy, discrepancyPercentage };
      }),
    getHistory: adminProcedure
      .input(z.object({ ingredientId: z.number() }))
      .query(({ input }) => db.getOpnameLogsByNumber(input.ingredientId.toString())),
  }),

  // ============ DASHBOARD ============
  dashboard: router({
    dailySales: adminProcedure
      .input(z.object({ date: z.date() }))
      .query(({ input }) => db.getDailySalesData(input.date)),
    topSellingItems: adminProcedure
      .input(z.object({ days: z.number().default(7) }))
      .query(({ input }) => db.getTopSellingItems(input.days)),
    notifications: protectedProcedure
      .input(z.object({ limit: z.number().default(20) }))
      .query(({ input }) => db.getNotifications(input.limit)),
    markNotificationRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => db.markNotificationAsRead(input.id)),
  }),

  // ============ EXPORT ============
  export: router({
    opnameReport: adminProcedure
      .input(
        z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(async () => {
        const logs = await db.getOpnameLogs(1000);
        const csv = [
          ["Opname Number", "Ingredient", "System Stock", "Physical Stock", "Discrepancy", "Discrepancy %", "Date"],
          ...logs.map((log: any) => [
            log.opnameNumber,
            log.ingredientId,
            log.systemStock,
            log.physicalStock,
            log.discrepancy,
            log.discrepancyPercentage,
            new Date(log.createdAt).toISOString(),
          ]),
        ]
          .map((row) => row.join(","))
          .join("\n");
        return csv;
      }),
    orderHistory: protectedProcedure
      .input(
        z.object({
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(async () => {
        const orders = await db.getOrders(1000);
        const csv = [
          ["Order Number", "Total Amount", "Discount", "Final Amount", "Status", "Date"],
          ...orders.map((order: any) => [
            order.orderNumber,
            order.totalAmount,
            order.discountAmount,
            order.finalAmount,
            order.status,
            new Date(order.createdAt).toISOString(),
          ]),
        ]
          .map((row) => row.join(","))
          .join("\n");
        return csv;
      }),
  }),
});

export type AppRouter = typeof appRouter;
