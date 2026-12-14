import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteDiscount, updateDiscount, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getClientIp } from "@/lib/security/rate-limit";

const patchSchema = z.object({
  code: z.string().trim().min(2).optional(),
  description: z.string().trim().nullable().optional(),
  discount_type: z.enum(["percentage", "fixed"]).optional(),
  discount_value: z.number().positive().optional(),
  min_order_amount: z.number().min(0).optional(),
  max_discount_amount: z.number().positive().nullable().optional(),
  usage_limit: z.number().int().positive().nullable().optional(),
  valid_until: z.string().nullable().optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    try {
      const { id } = await context.params;
      const body = patchSchema.parse(await req.json());
      if (body.discount_type === "percentage" && body.discount_value && body.discount_value > 100) {
        return NextResponse.json(
          { error: "Percentage discount cannot exceed 100%." },
          { status: 400 }
        );
      }

      const updated = await updateDiscount(id, {
        ...body,
        ...(body.valid_until !== undefined
          ? { valid_until: body.valid_until ? new Date(body.valid_until).toISOString() : null }
          : {}),
      });
      if (!updated) {
        return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
      }

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "DISCOUNT_UPDATED",
        resource_type: "discount",
        resource_id: updated.code,
        details: body,
        ip_address: getClientIp(req.headers),
      });

      return NextResponse.json({ discount: updated });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to update coupon." },
        { status: 400 }
      );
    }
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    const { id } = await context.params;
    await deleteDiscount(id);
    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "DISCOUNT_DELETED",
      resource_type: "discount",
      resource_id: id,
      ip_address: getClientIp(req.headers),
    });
    return NextResponse.json({ deleted: true });
  });
}
