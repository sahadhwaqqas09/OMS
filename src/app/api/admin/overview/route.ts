import { NextResponse } from "next/server";
import { listAuditLogs, listOrders, listProducts } from "@/lib/db";
import { getIntegrationStatus } from "@/lib/env";
import { withAdminAuth } from "@/lib/security/admin-route";

export async function GET() {
  return withAdminAuth(async () => {
    const [products, orders, recentLogs] = await Promise.all([
      listProducts({ includeUnpublished: true }),
      listOrders({}),
      listAuditLogs(12),
    ]);

    const paidOrders = orders.filter((o) => o.payment_status === "Paid");
    const totalRevenueInr = paidOrders.reduce((sum, o) => sum + Number(o.total_amount_inr), 0);
    const pendingOrders = orders.filter(
      (o) => !["Delivered", "Cancelled", "Refunded"].includes(o.delivery_status)
    ).length;
    const completedOrders = orders.filter((o) => o.delivery_status === "Delivered").length;

    const lowStockItems: Array<{
      productId: string;
      productName: string;
      volumeLabel: string;
      sku: string;
      stockQuantity: number;
    }> = [];

    for (const p of products) {
      for (const v of p.volumes) {
        if (v.stock_quantity <= 5) {
          lowStockItems.push({
            productId: p.id,
            productName: p.name,
            volumeLabel: v.volume_label,
            sku: v.sku,
            stockQuantity: v.stock_quantity,
          });
        }
      }
    }

    return NextResponse.json({
      metrics: {
        totalRevenueInr,
        totalOrders: orders.length,
        pendingOrders,
        completedOrders,
        productsCount: products.length,
        lowStockCount: lowStockItems.length,
      },
      lowStockItems,
      recentOrders: orders.slice(0, 6),
      recentActivity: recentLogs,
      integrations: getIntegrationStatus(),
    });
  });
}
