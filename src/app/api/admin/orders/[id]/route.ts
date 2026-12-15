import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteOrderById, getOrderById, updateOrderAdmin, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import type { DeliveryStatus, OrderStatus, PaymentStatus } from "@/lib/types";

const patchSchema = z.object({
  payment_status: z.enum(["Payment Pending", "Paid", "Failed", "Refunded"]).optional(),
  delivery_status: z
    .enum([
      "Order Placed",
      "Processing",
      "Packed",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled",
    ])
    .optional(),
  order_status: z
    .enum([
      "Payment Pending",
      "Paid",
      "Processing",
      "Packed",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled",
      "Refunded",
    ])
    .optional(),
  internal_notes: z.string().nullable().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async () => {
    const { id } = await context.params;
    const order = await getOrderById(id);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ order });
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    try {
      const { id } = await context.params;
      const body = patchSchema.parse(await req.json());
      const updated = await updateOrderAdmin(id, {
        payment_status: body.payment_status as PaymentStatus | undefined,
        delivery_status: body.delivery_status as DeliveryStatus | undefined,
        order_status: body.order_status as OrderStatus | undefined,
        internal_notes: body.internal_notes,
      });
      if (!updated) return NextResponse.json({ error: "Order not found." }, { status: 404 });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "ORDER_UPDATED",
        resource_type: "order",
        resource_id: updated.order_number,
        details: body,
      });

      return NextResponse.json({ order: updated });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to update order." },
        { status: 400 }
      );
    }
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    const { id } = await context.params;
    const existing = await getOrderById(id);
    if (!existing) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    await deleteOrderById(id);
    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "ORDER_DELETED",
      resource_type: "order",
      resource_id: existing.order_number,
    });
    return NextResponse.json({ deleted: true });
  });
}
