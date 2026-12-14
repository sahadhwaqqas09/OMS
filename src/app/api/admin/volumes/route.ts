import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createProductVolume,
  deleteProductVolume,
  listAllVolumesWithProduct,
  updateProductVolume,
  writeAuditLog,
} from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

const createSchema = z.object({
  product_id: z.string().min(1),
  volume_ml: z.number().int().positive(),
  volume_label: z.string().optional(),
  price_inr: z.number().positive(),
  sku: z.string().trim().min(2),
  stock_quantity: z.number().int().min(0),
  is_available: z.boolean().default(true),
});

const patchSchema = z.object({
  id: z.string().min(1),
  volume_ml: z.number().int().positive().optional(),
  volume_label: z.string().optional(),
  price_inr: z.number().positive().optional(),
  sku: z.string().trim().min(2).optional(),
  stock_quantity: z.number().int().min(0).optional(),
  is_available: z.boolean().optional(),
});

export async function GET() {
  return withAdminAuth(async () => {
    const volumes = await listAllVolumesWithProduct();
    return NextResponse.json({ volumes });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = createSchema.parse(await req.json());
      const volume = await createProductVolume(body);
      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "VOLUME_CREATED",
        resource_type: "product_volume",
        resource_id: volume.id,
        details: { sku: volume.sku, price_inr: volume.price_inr, volume_ml: volume.volume_ml },
      });
      return NextResponse.json({ volume }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not add volume." },
        { status: 400 }
      );
    }
  });
}

export async function PATCH(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = patchSchema.parse(await req.json());
      const { id, ...patch } = body;
      const updated = await updateProductVolume(id, patch);
      if (!updated) {
        return NextResponse.json({ error: "Volume not found." }, { status: 404 });
      }
      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "VOLUME_UPDATED",
        resource_type: "product_volume",
        resource_id: id,
        details: patch,
      });
      return NextResponse.json({ volume: updated });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not update volume." },
        { status: 400 }
      );
    }
  });
}

export async function DELETE(req: NextRequest) {
  return withAdminAuth(async (session) => {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Volume id required." }, { status: 400 });
    await deleteProductVolume(id);
    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "VOLUME_DELETED",
      resource_type: "product_volume",
      resource_id: id,
    });
    return NextResponse.json({ deleted: true });
  });
}
