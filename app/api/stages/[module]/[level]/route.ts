import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseModule } from "@/lib/modules";
import { getUserProgressMap } from "@/lib/progress";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ module: string; level: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { module: moduleParam, level: levelParam } = await params;
  const module = parseModule(moduleParam);
  const level = parseInt(levelParam, 10);

  if (!module || Number.isNaN(level)) {
    return NextResponse.json({ error: "无效参数" }, { status: 400 });
  }

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap[module];

  if (level > current.currentLevel) {
    return NextResponse.json(
      { error: "请先完成上一阶段自测" },
      { status: 403 }
    );
  }

  const stage = await prisma.stage.findUnique({
    where: { module_level: { module, level } },
    include: {
      lessons: { orderBy: { order: "asc" } },
      questions: { orderBy: { order: "asc" } },
    },
  });

  if (!stage) {
    return NextResponse.json({ error: "阶段不存在" }, { status: 404 });
  }

  const questionsForClient = stage.questions.map((q) => ({
    id: q.id,
    order: q.order,
    prompt: q.prompt,
    options: q.options ? (JSON.parse(q.options) as string[]) : null,
  }));

  return NextResponse.json({
    stage: {
      id: stage.id,
      module: stage.module,
      level: stage.level,
      title: stage.title,
      description: stage.description,
      content: stage.content,
      passScore: stage.passScore,
      lessons: stage.lessons,
      questions: questionsForClient,
    },
    lessonsCompleted: current.lessonsCompleted,
    canTakeTest: current.lessonsCompleted >= stage.lessons.length,
  });
}
