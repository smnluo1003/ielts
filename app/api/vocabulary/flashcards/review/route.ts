import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_STATUS = new Set(["NEW", "LEARNING", "MASTERED"]);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { vocabWordId, status } = await request.json();
  if (!vocabWordId || !status || !VALID_STATUS.has(status)) {
    return NextResponse.json({ error: "参数无效" }, { status: 400 });
  }

  const word = await prisma.vocabWord.findUnique({
    where: { id: vocabWordId },
    include: { stage: true },
  });
  if (!word || word.stage.module !== "VOCABULARY") {
    return NextResponse.json({ error: "词汇不存在" }, { status: 404 });
  }

  const review = await prisma.flashcardReview.upsert({
    where: {
      userId_vocabWordId: {
        userId: session.id,
        vocabWordId,
      },
    },
    create: {
      userId: session.id,
      vocabWordId,
      status,
    },
    update: { status },
  });

  return NextResponse.json({ review });
}
