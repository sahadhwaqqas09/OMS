import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createProduct, listProducts, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getClientIp } from "@/lib/security/rate-limit";
import { FRAGRANCE_FAMILIES } from "@/lib/types";

const createProductSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  brand: z.string().trim().min(2).default("ONE MAN SHOW PERFUMES"),
  category_id: z.string().nullable().optional(),
  fragrance_family: z.enum(FRAGRANCE_FAMILIES as [string, ...string[]]),
  short_description: z.string().trim().min(5),
  description: z.string().trim().min(10),
  top_notes: z.array(z.string()).default([]),
  heart_notes: z.array(z.string()).default([]),
  base_notes: z.array(z.string()).default([]),
  concentration: z.string().trim().default("Extrait de Parfum"),
  is_featured: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  is_new_arrival: z.boolean().default(false),
  is_published: z.boolean().default(true),
  volumes: z
    .array(
      z.object({
        volume_ml: z.number().int().positive(),
        volume_label: z.string().optional(),
        price_inr: z.number().positive(),
        sku: z.string().trim().min(2),
        stock_quantity: z.number().int().min(0),
        is_available: z.boolean().default(true),
      })
    )
    .min(1, "At least one volume & price is required."),
  images: z
    .array(
      z.object({
        image_url: z.string().min(1),
        storage_path: z.string().nullable().optional(),
        alt_text: z.string().optional(),
        is_primary: z.boolean().optional(),
      })
    )
    .default([]),
});

export async function GET() {
  return withAdminAuth(async () => {
    const products = await listProducts({ includeUnpublished: true });
    return NextResponse.json({ products });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = createProductSchema.parse(await req.json());
      const product = await createProduct(
        {
          name: body.name,
          slug: body.slug,
          brand: body.brand,
          category_id: body.category_id ?? null,
          fragrance_family: body.fragrance_family as (typeof FRAGRANCE_FAMILIES)[number],
          short_description: body.short_description,
          description: body.description,
          top_notes: body.top_notes,
          heart_notes: body.heart_notes,
          base_notes: body.base_notes,
          concentration: body.concentration,
          is_featured: body.is_featured,
          is_best_seller: body.is_best_seller,
          is_new_arrival: body.is_new_arrival,
          is_published: body.is_published,
        },
        body.volumes,
        body.images.length > 0
          ? body.images
          : [{ image_url: "/images/royal-oud-signature.jpg", is_primary: true }]
      );

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "PRODUCT_CREATED",
        resource_type: "product",
        resource_id: product.id,
        details: { name: product.name, slug: product.slug },
        ip_address: getClientIp(req.headers),
      });

      return NextResponse.json({ product }, { status: 201 });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json({ error: err.errors[0]?.message ?? "Invalid product data." }, { status: 400 });
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not create product." },
        { status: 400 }
      );
    }
  });
}
