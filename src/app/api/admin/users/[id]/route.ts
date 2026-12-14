import { NextRequest, NextResponse } from "next/server";
import { deleteAdminUser, findAdminById, listAdminUsers, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { getClientIp } from "@/lib/security/rate-limit";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(async (session) => {
    const { id } = await context.params;

    if (id === session.userId) {
      return NextResponse.json(
        { error: "You cannot delete your own currently signed-in administrator account." },
        { status: 400 }
      );
    }

    const all = await listAdminUsers();
    if (all.length <= 1) {
      return NextResponse.json(
        { error: "Cannot delete the last remaining administrator account." },
        { status: 400 }
      );
    }

    const target = await findAdminById(id);
    if (!target) {
      return NextResponse.json({ error: "Administrator not found." }, { status: 404 });
    }

    await deleteAdminUser(id);

    await writeAuditLog({
      actor_type: "admin",
      actor_id: session.userId,
      actor_email: session.email,
      action: "ADMIN_USER_DELETED",
      resource_type: "admin_users",
      resource_id: id,
      details: { deletedEmail: target.email, deletedUsername: target.username },
      ip_address: getClientIp(req.headers),
    });

    return NextResponse.json({ deleted: true });
  });
}
