import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/admin-auth";
import { getAccessAuditLogs, updateShopAccessState } from "@/lib/supabase";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const logs = await getAccessAuditLogs(params.slug);
  return NextResponse.json({ logs });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Only an authenticated administrator can change shop access." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const enabled = Boolean(body.enabled);
    const confirmation = String(body.confirmation || "").trim().toLowerCase();

    if (confirmation !== "yes") {
      return NextResponse.json(
        {
          error: 'Confirmation cancelled: you must type "yes" to confirm changing shop access.',
        },
        { status: 400 }
      );
    }

    const changedBy = `${session.displayName} (${session.username})`;
    const result = await updateShopAccessState(params.slug, enabled, changedBy);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to update shop access." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      shop: result.shop,
      auditLog: result.auditLog,
      persistedToDb: result.persistedToDb,
      warning: result.warning,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Invalid request payload" },
      { status: 400 }
    );
  }
}
