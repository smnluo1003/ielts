import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { FlashcardDeck } from "@/components/FlashcardDeck";
import { TOTAL_VOCAB_COUNT } from "@/data/ielts-vocabulary";
import { prisma } from "@/lib/prisma";

export default async function FlashcardsPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { level } = await searchParams;
  const stageCount = await prisma.stage.count({
    where: { module: "VOCABULARY" },
  });

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <Link href="/learn/vocabulary" style={{ fontSize: "0.9rem" }}>
          ← 返回词汇模块
        </Link>
        <h1 style={{ marginTop: "1rem" }}>📇 词汇闪卡</h1>
        <p style={{ color: "var(--muted)", marginTop: "0.35rem" }}>
          共 {TOTAL_VOCAB_COUNT} 个雅思核心词 · {stageCount} 个进阶阶段 · 点击翻转记忆
        </p>

        <div style={{ marginTop: "1.5rem", maxWidth: 520, marginLeft: "auto", marginRight: "auto" }}>
          <FlashcardDeck initialLevel={level} />
        </div>
      </main>
    </>
  );
}
