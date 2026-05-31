import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { compareSentence } from "@/lib/dictation-score";
import { getUserProgressMap } from "@/lib/progress";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { level, sentenceId, text } = await request.json();
  const stageLevel = Number(level);

  if (!stageLevel || !sentenceId || typeof text !== "string") {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 });
  }

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap.LISTENING;

  if (stageLevel !== current.currentLevel) {
    return NextResponse.json(
      { error: "只能练习当前阶段的听写" },
      { status: 403 }
    );
  }

  const stage = await prisma.stage.findUnique({
    where: { module_level: { module: "LISTENING", level: stageLevel } },
    include: { lessons: true },
  });

  if (!stage) {
    return NextResponse.json({ error: "阶段不存在" }, { status: 404 });
  }

  if (current.lessonsCompleted < stage.lessons.length) {
    return NextResponse.json(
      { error: "请先阅读本阶段听写技巧" },
      { status: 403 }
    );
  }

  const sentence = await prisma.dictationSentence.findFirst({
    where: { id: sentenceId, stageId: stage.id },
  });

  if (!sentence) {
    return NextResponse.json({ error: "句子不存在" }, { status: 404 });
  }

  const scored = compareSentence(sentence.sentence, text);

  return NextResponse.json({
    result: {
      sentenceId: sentence.id,
      order: sentence.order,
      expected: scored.expected,
      actual: scored.actual,
      score: scored.score,
      isExact: scored.isExact,
      feedback: scored.feedback,
      wordDiffs: scored.wordDiffs,
      hintZh: sentence.hintZh,
      focusWord: sentence.focusWord,
      explanation: sentence.explanation,
      exampleZh: sentence.exampleZh,
    },
  });
}
