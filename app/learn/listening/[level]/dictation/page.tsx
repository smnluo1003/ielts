import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { getUserProgressMap } from "@/lib/progress";
import { DictationPractice } from "@/components/DictationPractice";

export default async function DictationPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { level: levelParam } = await params;
  const level = parseInt(levelParam, 10);
  if (Number.isNaN(level)) notFound();

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap.LISTENING;

  if (level > current.currentLevel) {
    redirect("/learn/listening");
  }

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <Link href={`/learn/listening/${level}`} style={{ fontSize: "0.9rem" }}>
          ← 返回学习
        </Link>
        <h1 style={{ marginTop: "1rem" }}>阶段 {level} 听写练习</h1>

        <div style={{ marginTop: "1.5rem" }}>
          <DictationPractice level={level} modulePath="listening" />
        </div>
      </main>
    </>
  );
}
