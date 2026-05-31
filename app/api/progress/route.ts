import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserProgressMap } from "@/lib/progress";
import { MODULES } from "@/lib/modules";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const progressMap = await getUserProgressMap(session.id);
  const stageCounts = await prisma.stage.groupBy({
    by: ["module"],
    _max: { level: true },
  });
  const maxByModule = Object.fromEntries(
    stageCounts.map((s) => [s.module, s._max.level ?? 1])
  );

  const recentTests = await prisma.testResult.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const modules = MODULES.map((module) => {
    const p = progressMap[module];
    const maxLevel = maxByModule[module] ?? 3;
    return {
      module,
      currentLevel: p.currentLevel,
      lessonsCompleted: p.lessonsCompleted,
      maxLevel,
      percent: Math.round(
        ((p.currentLevel - 1) / maxLevel) * 100 +
          (p.lessonsCompleted / 3) * (100 / maxLevel)
      ),
    };
  });

  return NextResponse.json({ modules, recentTests });
}
