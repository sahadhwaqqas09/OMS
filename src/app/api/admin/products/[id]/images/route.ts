import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { addProductImage, deleteProductImage, getProductById, writeAuditLog } from "@/lib/db";
import { envConfig, isSupabaseConfigured } from "@/lib/env";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    try {
      const { id } = await context.params;
      const product = await getProductById(id);
      if (!product) {
        return NextResponse.json({ error: "Product not found." }, { status: 404 });
      }

      const formData = await req.formData();
      const file = formData.get("file");
      const isPrimary = formData.get("isPrimary") === "true";

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Image file is required." }, { status: 400 });
      }
      if (!ALLOWED_MIME.has(file.type)) {
        return NextResponse.json(
          { error: "Only JPG, PNG, and WEBP image files are permitted." },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json({ error: "Image exceeds 5 MB maximum size." }, { status: 400 });
      }

      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const fileName = `${product.slug}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      let imageUrl = "";
      let storagePath: string | null = null;

      if (isSupabaseConfigured()) {
        const supabase = getSupabaseAdmin();
        storagePath = `products/${product.id}/${fileName}`;
        const { error: uploadErr } = await supabase.storage
          .from(envConfig.supabaseStorageBucket)
          .upload(storagePath, buffer, {
            contentType: file.type,
            upsert: true,
          });
        if (uploadErr) {
          return NextResponse.json({ error: uploadErr.message }, { status: 500 });
        }
        const { data: pub } = supabase.storage
          .from(envConfig.supabaseStorageBucket)
          .getPublicUrl(storagePath);
        imageUrl = pub.publicUrl;
      } else {
        // Safe Development Mode local disk storage (never stored inside JSON/DB)
        try {
          const uploadDir = path.join(process.cwd(), "public", "uploads");
          fs.mkdirSync(uploadDir, { recursive: true });
          fs.writeFileSync(path.join(uploadDir, fileName), buffer);
          imageUrl = `/uploads/${fileName}`;
          storagePath = `uploads/${fileName}`;
        } catch {
          return NextResponse.json(
            {
              error:
                "Supabase Storage is not configured and local filesystem is read-only. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment variables.",
            },
            { status: 503 }
          );
        }
      }

      const imageRecord = await addProductImage({
        product_id: product.id,
        image_url: imageUrl,
        storage_path: storagePath,
        alt_text: `${product.name} by ${product.brand}`,
        is_primary: isPrimary || product.images.length === 0,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "PRODUCT_IMAGE_UPLOADED",
        resource_type: "product_image",
        resource_id: imageRecord.id,
        details: { productId: product.id, imageUrl },
      });

      return NextResponse.json({ image: imageRecord }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Image upload failed." },
        { status: 500 }
      );
    }
  });
}

export async function DELETE(req: NextRequest) {
  return withAdminAuth(async (session) => {
    const imageId = req.nextUrl.searchParams.get("imageId");
    if (!imageId) {
      return NextResponse.json({ error: "imageId is required." }, { status: 400 });
    }
    await deleteProductImage(imageId);
    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "PRODUCT_IMAGE_DELETED",
      resource_type: "product_image",
      resource_id: imageId,
    });
    return NextResponse.json({ deleted: true });
  });
}
