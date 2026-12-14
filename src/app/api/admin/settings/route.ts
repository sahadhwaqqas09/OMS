import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createDiscount,
  getStoreSettings,
  listDiscounts,
  updateWebsiteSettingsOnly,
  writeAuditLog,
} from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

const settingsSchema = z.object({
  hero_headline: z.string().trim().min(3).optional(),
  hero_subheadline: z.string().trim().min(5).optional(),
  standard_delivery_fee_inr: z.number().min(0).optional(),
  free_shipping_threshold_inr: z.number().min(0).optional(),
});

const discountSchema = z.object({
  code: z.string().trim().min(3),
  description: z.string().optional(),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.number().positive(),
  min_order_amount: z.number().min(0).optional(),
  max_discount_amount: z.number().positive().nullable().optional(),
});

export async function GET() {
  return withAdminAuth(async () => {
    const [settings, discounts] = await Promise.all([getStoreSettings(), listDiscounts()]);
    return NextResponse.json({ settings, discounts });
  });
}

export async function PATCH(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = settingsSchema.parse(await req.json());
      const updated = await updateWebsiteSettingsOnly(body);
      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "WEBSITE_SETTINGS_UPDATED",
        resource_type: "store_settings",
        details: body,
      });
      return NextResponse.json({ settings: updated });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to update settings." },
        { status: 400 }
      );
    }
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = discountSchema.parse(await req.json());
      const discount = await createDiscount(body);
      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "DISCOUNT_CREATED",
        resource_type: "discount",
        resource_id: discount.code,
      });
      return NextResponse.json({ discount }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not create discount." },
        { status: 400 }
      );
    }
  });
}
