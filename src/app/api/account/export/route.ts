import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/server/session";
import { db } from "@/server/db";
import { bodyMetrics, foodLogs, foods, mealPlans, planItems, planMeals, profiles, waterLogs } from "@/server/db/schema";
import { inArray } from "drizzle-orm";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = session.user.id;
  const plans = await db.select().from(mealPlans).where(eq(mealPlans.userId, id));
  const meals = plans.length ? await db.select().from(planMeals).where(inArray(planMeals.planId, plans.map((p) => p.id))) : [];
  const items = meals.length ? await db.select().from(planItems).where(inArray(planItems.planMealId, meals.map((m) => m.id))) : [];
  const data = {
    exportedAt: new Date().toISOString(),
    user: { name: session.user.name, email: session.user.email, consentAt: (session.user as { consentAt?: Date | null }).consentAt ?? null, consentVersion: (session.user as { consentVersion?: string | null }).consentVersion ?? null },
    profile: (await db.select().from(profiles).where(eq(profiles.userId, id)))[0] ?? null,
    plans, meals, items,
    foodLogs: await db.select().from(foodLogs).where(eq(foodLogs.userId, id)),
    waterLogs: await db.select().from(waterLogs).where(eq(waterLogs.userId, id)),
    bodyMetrics: await db.select().from(bodyMetrics).where(eq(bodyMetrics.userId, id)),
    customFoods: await db.select().from(foods).where(eq(foods.userId, id)),
  };
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="wanwan-export.json"' },
  });
}
