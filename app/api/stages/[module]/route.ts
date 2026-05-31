import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseModule } from "@/lib/modules";
import { getUserProgressMap } from "@/lib/progress";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ module: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { module: moduleParam } = await params;
  const module = parseModule(moduleParam);
  if (!module) {
    return NextResponse.json({ error: "无效模块" }, { status: 400 });
  }

  const stages = await prisma.stage.findMany({
    where: { module },
    orderBy: { level: "asc" },
    include: {
      _count: { select: { lessons: true, questions: true } },
    },
  });

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap[module];

  const enriched = stages.map((s) => ({
    ...s,
    unlocked: s.level <= current.currentLevel,
    completed: s.level < current.currentLevel,
    isCurrent: s.level === current.currentLevel,
  }));

  return NextResponse.json({
    module,
    currentLevel: current.currentLevel,
    lessonsCompleted: current.lessonsCompleted,
    stages: enriched,
  });
}
