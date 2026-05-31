import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { WordList } from "@/components/WordList";
import {
  IELTS_VOCABULARY_STAGES,
  TOTAL_VOCAB_COUNT,
} from "@/data/ielts-vocabulary";
import { getExampleZhOrFallback } from "@/lib/example-zh";

export default async function VocabularyWordListPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const words = IELTS_VOCABULARY_STAGES.flatMap((stage) =>
    stage.lessonGroups.flatMap((group) =>
      group.words.map((word) => ({
        word: word.word,
        pos: word.pos,
        meaningZh: word.meaningZh,
        example: word.example,
        exampleZh: getExampleZhOrFallback(word.example, word.meaningZh),
        collocations: word.collocations ?? null,
        stageLevel: stage.level,
        stageTitle: stage.title,
      }))
    )
  );

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <Link href="/learn/vocabulary" style={{ fontSize: "0.9rem" }}>
          ← 返回词汇模块
        </Link>
        <h1 style={{ marginTop: "1rem" }}>📋 完整词汇表</h1>
        <p style={{ color: "var(--muted)", marginTop: "0.35rem" }}>
          共 {TOTAL_VOCAB_COUNT} 词 · {IELTS_VOCABULARY_STAGES.length} 个阶段 · 支持搜索与按阶段筛选
        </p>

        <div style={{ marginTop: "1.5rem" }}>
          <WordList
            words={words}
            totalCount={TOTAL_VOCAB_COUNT}
            stageCount={IELTS_VOCABULARY_STAGES.length}
          />
        </div>
      </main>
    </>
  );
}
