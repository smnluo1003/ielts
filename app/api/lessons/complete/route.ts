import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ModuleType } from "@prisma/client";
import { markLessonComplete } from "@/lib/progress";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { module, level, lessonOrder } = await request.json();
  if (!module || !level || !lessonOrder) {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 });
  }

  const stage = await prisma.stage.findUnique({
    where: {
      module_level: { module: module as ModuleType, level: Number(level) },
    },
    include: { _count: { select: { lessons: true } } },
  });

  if (!stage) {
    return NextResponse.json({ error: "阶段不存在" }, { status: 404 });
  }

  await markLessonComplete(
    session.id,
    stage.module,
    stage.level,
    Number(lessonOrder),
    stage._count.lessons
  );

  const progress = await prisma.userProgress.findUnique({
    where: {
      userId_module: { userId: session.id, module: stage.module },
    },
  });

  return NextResponse.json({
    lessonsCompleted: progress?.lessonsCompleted ?? 0,
    canTakeTest:
      (progress?.lessonsCompleted ?? 0) >= stage._count.lessons,
  });
}
