import { NextRequest, NextResponse } from "next/server";
import { deleteCategory, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    const { id } = await context.params;
    await deleteCategory(id);
    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "CATEGORY_DELETED",
      resource_type: "product_category",
      resource_id: id,
    });
    return NextResponse.json({ deleted: true });
  });
}
