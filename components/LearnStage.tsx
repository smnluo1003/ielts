"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Lesson = {
  id: string;
  order: number;
  title: string;
  body: string;
  example: string | null;
};

type StageData = {
  id: string;
  module: string;
  level: number;
  title: string;
  description: string;
  content: string;
  passScore: number;
  lessons: Lesson[];
  questions: { id: string; order: number }[];
};

type LearnStageProps = {
  stage: StageData;
  modulePath: string;
  lessonsCompleted: number;
  canTakeTest: boolean;
};

export function LearnStage({
  stage,
  modulePath,
  lessonsCompleted: initialCompleted,
  canTakeTest: initialCanTest,
}: LearnStageProps) {
  const router = useRouter();
  const [activeLesson, setActiveLesson] = useState(
    Math.min(initialCompleted, stage.lessons.length - 1)
  );
  const [lessonsCompleted, setLessonsCompleted] = useState(initialCompleted);
  const [canTakeTest, setCanTakeTest] = useState(initialCanTest);
  const [marking, setMarking] = useState(false);

  const lesson = stage.lessons[activeLesson];
  const lessonDone = activeLesson < lessonsCompleted;

  async function markComplete() {
    if (lessonDone || marking) return;
    setMarking(true);
    const res = await fetch("/api/lessons/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module: stage.module,
        level: stage.level,
        lessonOrder: lesson.order,
      }),
    });
    const data = await res.json();
    setMarking(false);
    if (res.ok) {
      setLessonsCompleted(data.lessonsCompleted);
      setCanTakeTest(data.canTakeTest);
      router.refresh();
    }
  }

  return (
    <div>
      <div className="lesson-nav">
        {stage.lessons.map((l, i) => (
          <button
            key={l.id}
            type="button"
            className={`lesson-tab ${i === activeLesson ? "active" : ""}`}
            onClick={() => setActiveLesson(i)}
          >
            {i < lessonsCompleted ? "✓ " : ""}
            {l.title}
          </button>
        ))}
      </div>

      <div className="card">
        <h2>{lesson.title}</h2>
        <p style={{ marginTop: "1rem", whiteSpace: "pre-wrap" }}>{lesson.body}</p>
        {lesson.example && (
          <blockquote
            style={{
              marginTop: "1rem",
              padding: "1rem",
              borderLeft: "3px solid var(--accent)",
              background: "var(--bg)",
              borderRadius: "0 8px 8px 0",
              color: "var(--muted)",
              fontStyle: "italic",
            }}
          >
            {lesson.example}
          </blockquote>
        )}

        <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          {!lessonDone && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={markComplete}
              disabled={marking}
            >
              {marking ? "保存中…" : "标记本课已完成"}
            </button>
          )}
          {lessonDone && (
            <span className="badge badge-success">本课已完成</span>
          )}
          {activeLesson < stage.lessons.length - 1 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setActiveLesson((i) => i + 1)}
            >
              下一课 →
            </button>
          )}
        </div>
      </div>

      {stage.module === "VOCABULARY" && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h3>词汇闪卡</h3>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.35rem" }}>
            用闪卡巩固本阶段单词，再参加自测效果更好
          </p>
          <Link
            href={`/learn/vocabulary/flashcards?level=${stage.level}`}
            className="btn btn-secondary"
            style={{ marginTop: "0.75rem", display: "inline-flex" }}
          >
            📇 本阶段闪卡
          </Link>
        </div>
      )}

      {stage.module === "LISTENING" && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h3>听写练习</h3>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.35rem" }}>
            本阶段 32 句听写，播放音频后拼写完整句子，提交后逐词批改
          </p>
          {canTakeTest ? (
            <Link
              href={`/learn/listening/${stage.level}/dictation`}
              className="btn btn-primary"
              style={{ marginTop: "0.75rem", display: "inline-flex" }}
            >
              开始听写（32 句）
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: "0.75rem" }}
              disabled
            >
              请先阅读听写技巧
            </button>
          )}
        </div>
      )}

      {stage.module !== "LISTENING" && (
      <div className="card" style={{ marginTop: "1rem" }}>
        <h3>阶段自测</h3>
        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.35rem" }}>
          完成全部 {stage.lessons.length} 课后解锁 · 得分 ≥ {stage.passScore}% 自动晋级下一阶段
        </p>
        <p style={{ marginTop: "0.5rem", fontSize: "0.9rem" }}>
          进度：{lessonsCompleted} / {stage.lessons.length} 课
        </p>
        {canTakeTest ? (
          <Link
            href={`/learn/${modulePath}/${stage.level}/test`}
            className="btn btn-primary"
            style={{ marginTop: "1rem", display: "inline-flex" }}
          >
            开始自测（{stage.questions.length} 题）
          </Link>
        ) : (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ marginTop: "1rem" }}
            disabled
          >
            请先完成全部课程
          </button>
        )}
      </div>
      )}
    </div>
  );
}
