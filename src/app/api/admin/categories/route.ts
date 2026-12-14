import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createCategory, listCategories, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

const schema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
  fragrance_family: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  display_order: z.number().int().optional(),
});

export async function GET() {
  return withAdminAuth(async () => {
    const categories = await listCategories();
    return NextResponse.json({ categories });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = schema.parse(await req.json());
      const category = await createCategory(body);
      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "CATEGORY_CREATED",
        resource_type: "product_category",
        resource_id: category.id,
        details: { name: category.name },
      });
      return NextResponse.json({ category }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to create category." },
        { status: 400 }
      );
    }
  });
}
