import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createDiscount, listDiscounts, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getClientIp } from "@/lib/security/rate-limit";

const createSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Coupon code must be at least 2 characters.")
    .regex(/^[a-zA-Z0-9_-]+$/, "Coupon code may only contain letters, numbers, underscores, and hyphens."),
  description: z.string().trim().optional(),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.number().positive("Discount value must be greater than zero."),
  min_order_amount: z.number().min(0, "Shopping limit cannot be negative.").default(0),
  max_discount_amount: z.number().positive().nullable().optional(),
  usage_limit: z.number().int().positive().nullable().optional(),
  valid_until: z.string().nullable().optional(),
  is_active: z.boolean().default(true),
});

export async function GET() {
  return withAdminAuth(async () => {
    const discounts = await listDiscounts();
    return NextResponse.json({ discounts });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = createSchema.parse(await req.json());
      if (body.discount_type === "percentage" && body.discount_value > 100) {
        return NextResponse.json(
          { error: "Percentage discount cannot exceed 100%." },
          { status: 400 }
        );
      }

      const discount = await createDiscount({
        code: body.code,
        description: body.description || null,
        discount_type: body.discount_type,
        discount_value: body.discount_value,
        min_order_amount: body.min_order_amount,
        max_discount_amount: body.max_discount_amount ?? null,
        usage_limit: body.usage_limit ?? null,
        valid_until: body.valid_until ? new Date(body.valid_until).toISOString() : null,
        is_active: body.is_active,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "DISCOUNT_CREATED",
        resource_type: "discount",
        resource_id: discount.code,
        details: {
          discount_type: discount.discount_type,
          discount_value: discount.discount_value,
          min_order_amount: discount.min_order_amount,
        },
        ip_address: getClientIp(req.headers),
      });

      return NextResponse.json({ discount }, { status: 201 });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json(
          { error: err.errors[0]?.message ?? "Invalid coupon data." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not create coupon." },
        { status: 400 }
      );
    }
  });
}
