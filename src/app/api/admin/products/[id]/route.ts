import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteProduct, getProductById, updateProduct, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getClientIp } from "@/lib/security/rate-limit";
import { FRAGRANCE_FAMILIES } from "@/lib/types";

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/).optional(),
  brand: z.string().trim().min(2).optional(),
  category_id: z.string().nullable().optional(),
  fragrance_family: z.enum(FRAGRANCE_FAMILIES as [string, ...string[]]).optional(),
  short_description: z.string().trim().min(5).optional(),
  description: z.string().trim().min(10).optional(),
  top_notes: z.array(z.string()).optional(),
  heart_notes: z.array(z.string()).optional(),
  base_notes: z.array(z.string()).optional(),
  concentration: z.string().trim().optional(),
  is_featured: z.boolean().optional(),
  is_best_seller: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  is_published: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async () => {
    const { id } = await context.params;
    const product = await getProductById(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product });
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
      const updated = await updateProduct(id, {
        ...body,
        fragrance_family: body.fragrance_family as (typeof FRAGRANCE_FAMILIES)[number] | undefined,
      });
      if (!updated) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "PRODUCT_UPDATED",
        resource_type: "product",
        resource_id: id,
        details: { updatedFields: Object.keys(body) },
        ip_address: getClientIp(req.headers),
      });

      return NextResponse.json({ product: updated });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to update product." },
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
    const existing = await getProductById(id);
    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    await deleteProduct(id);
    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "PRODUCT_DELETED",
      resource_type: "product",
      resource_id: id,
      details: { name: existing.name },
      ip_address: getClientIp(req.headers),
    });
    return NextResponse.json({ deleted: true });
  });
}
