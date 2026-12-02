import { NextResponse } from "next/server";
import { getSession, needsConsent } from "@/server/session";
import { searchFoods } from "@/server/services/foods";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (needsConsent(session)) return NextResponse.json({ error: "consent_required" }, { status: 403 });
  const q = new URL(req.url).searchParams.get("q") ?? "";
  if (q.length > 80) return NextResponse.json([]);
  return NextResponse.json(await searchFoods(session.user.id, q));
}
