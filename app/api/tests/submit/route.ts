import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ModuleType } from "@prisma/client";
import { submitTestResult } from "@/lib/progress";
import { getUserProgressMap } from "@/lib/progress";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { module, level, answers } = await request.json();

  if (!module || !level || !Array.isArray(answers)) {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 });
  }

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap[module as ModuleType];

  if (Number(level) !== current.currentLevel) {
    return NextResponse.json(
      { error: "只能测试当前阶段" },
      { status: 403 }
    );
  }

  const stage = await prisma.stage.findUnique({
    where: {
      module_level: {
        module: module as ModuleType,
        level: Number(level),
      },
    },
    include: { questions: { orderBy: { order: "asc" } } },
  });

  if (!stage) {
    return NextResponse.json({ error: "阶段不存在" }, { status: 404 });
  }

  const lessonCount = await prisma.lesson.count({
    where: { stageId: stage.id },
  });
  if (current.lessonsCompleted < lessonCount) {
    return NextResponse.json(
      { error: "请先完成本阶段全部课程" },
      { status: 403 }
    );
  }

  let correct = 0;
  const details = stage.questions.map((q) => {
    const userAnswer =
      answers.find((a: { questionId: string }) => a.questionId === q.id)
        ?.answer ?? "";
    const normalized = (s: string) => s.trim().toLowerCase();
    const isCorrect =
      normalized(userAnswer) === normalized(q.correctAnswer);
    if (isCorrect) correct += 1;
    return {
      questionId: q.id,
      prompt: q.prompt,
      userAnswer,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      isCorrect,
    };
  });

  const score = Math.round((correct / stage.questions.length) * 100);
  const { passed } = await submitTestResult(
    session.id,
    stage.module,
    stage.level,
    score,
    stage.passScore
  );

  const updatedProgress = await getUserProgressMap(session.id);

  return NextResponse.json({
    score,
    passed,
    passScore: stage.passScore,
    correct,
    total: stage.questions.length,
    details,
    advanced: passed
      ? updatedProgress[stage.module].currentLevel > stage.level
      : false,
    newLevel: updatedProgress[stage.module].currentLevel,
  });
}
