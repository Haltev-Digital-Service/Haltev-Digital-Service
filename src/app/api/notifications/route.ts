import { NextResponse } from "next/server";
import { listNotifications } from "@/features/notifications/service";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  return NextResponse.json(await listNotifications(session));
}
