import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dictationAudioUrl } from "@/lib/dictation-audio";
import { getUserProgressMap } from "@/lib/progress";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ level: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { level: levelParam } = await params;
  const level = parseInt(levelParam, 10);
  if (Number.isNaN(level)) {
    return NextResponse.json({ error: "无效阶段" }, { status: 400 });
  }

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap.LISTENING;

  if (level > current.currentLevel) {
    return NextResponse.json(
      { error: "请先完成上一阶段听写" },
      { status: 403 }
    );
  }

  const stage = await prisma.stage.findUnique({
    where: { module_level: { module: "LISTENING", level } },
    include: {
      dictationSentences: { orderBy: { order: "asc" } },
      lessons: { orderBy: { order: "asc" } },
    },
  });

  if (!stage) {
    return NextResponse.json({ error: "阶段不存在" }, { status: 404 });
  }

  const sentences = stage.dictationSentences.map((s) => ({
    id: s.id,
    order: s.order,
    focusWord: s.focusWord,
    audioUrl: dictationAudioUrl(s.audioSlug),
  }));

  return NextResponse.json({
    stage: {
      id: stage.id,
      level: stage.level,
      title: stage.title,
      description: stage.description,
      passScore: stage.passScore,
      lessonCount: stage.lessons.length,
    },
    sentences,
    lessonsCompleted: current.lessonsCompleted,
    canSubmit: current.lessonsCompleted >= stage.lessons.length,
  });
}
