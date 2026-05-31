"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BreakdownView, PronounceButton } from "@/components/FlashcardExtras";
import type { WordBreakdown } from "@/lib/word-breakdown";

type Card = {
  id: string;
  word: string;
  phonetic: string | null;
  partOfSpeech: string | null;
  meaningZh: string;
  meaningEn: string | null;
  example: string | null;
  exampleZh: string | null;
  exampleAudioUrl: string | null;
  collocations: string | null;
  audioUrl: string;
  breakdown: WordBreakdown | null;
  stageLevel: number;
  stageTitle: string;
  status: string;
};

type Stats = {
  total: number;
  new: number;
  learning: number;
  mastered: number;
};

type FlashcardDeckProps = {
  initialLevel?: string;
};

export function FlashcardDeck({ initialLevel }: FlashcardDeckProps) {
  const [level, setLevel] = useState(initialLevel ?? "all");
  const [filter, setFilter] = useState("all");
  const [cards, setCards] = useState<Card[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [maxLevel, setMaxLevel] = useState(12);

  const loadCards = useCallback(async () => {
    setLoading(true);
    const res = await fetch(
      `/api/vocabulary/flashcards?level=${level}&filter=${filter}`
    );
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setCards(data.cards);
      setStats(data.stats);
      setMaxLevel(data.maxLevel ?? 12);
      setIndex(0);
      setFlipped(false);
    }
  }, [level, filter]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const current = cards[index];

  async function setStatus(status: "NEW" | "LEARNING" | "MASTERED") {
    if (!current) return;
    await fetch("/api/vocabulary/flashcards/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vocabWordId: current.id, status }),
    });
    const next = [...cards];
    next[index] = { ...current, status };
    setCards(next);
    if (stats) {
      const prev = current.status;
      const updated = { ...stats };
      if (prev === "NEW") updated.new--;
      if (prev === "LEARNING") updated.learning--;
      if (prev === "MASTERED") updated.mastered--;
      if (status === "NEW") updated.new++;
      if (status === "LEARNING") updated.learning++;
      if (status === "MASTERED") updated.mastered++;
      setStats(updated);
    }
    goNext();
  }

  function goNext() {
    setFlipped(false);
    if (index < cards.length - 1) {
      setIndex((i) => i + 1);
    } else {
      setIndex(0);
    }
  }

  function goPrev() {
    setFlipped(false);
    setIndex((i) => (i > 0 ? i - 1 : cards.length - 1));
  }

  if (loading) {
    return <p style={{ color: "var(--muted)" }}>加载词汇卡…</p>;
  }

  if (cards.length === 0) {
    return (
      <div className="card">
        <p>当前筛选下没有词汇卡。</p>
        <p style={{ color: "var(--muted)", marginTop: "0.5rem", fontSize: "0.9rem" }}>
          尝试切换阶段或筛选条件，或继续学习解锁更多词汇。
        </p>
        <Link href="/learn/vocabulary" className="btn btn-primary" style={{ marginTop: "1rem", display: "inline-flex" }}>
          返回词汇模块
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flash-controls card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
          <label className="label" style={{ margin: 0 }}>
            阶段
            <select
              className="input"
              style={{ width: "auto", marginLeft: "0.5rem" }}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="all">全部已解锁</option>
              {Array.from({ length: maxLevel }, (_, i) => i + 1).map((l) => (
                <option key={l} value={String(l)}>
                  阶段 {l}
                </option>
              ))}
            </select>
          </label>
          <label className="label" style={{ margin: 0 }}>
            筛选
            <select
              className="input"
              style={{ width: "auto", marginLeft: "0.5rem" }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">全部</option>
              <option value="new">未学习</option>
              <option value="learning">复习中</option>
              <option value="mastered">已掌握</option>
            </select>
          </label>
        </div>
        {stats && (
          <p style={{ marginTop: "0.75rem", fontSize: "0.85rem", color: "var(--muted)" }}>
            共 {stats.total} 张 · 未学 {stats.new} · 复习 {stats.learning} · 掌握 {stats.mastered}
          </p>
        )}
      </div>

      <p style={{ textAlign: "center", marginBottom: "0.5rem", fontSize: "0.9rem", color: "var(--muted)" }}>
        {index + 1} / {cards.length} · 阶段 {current.stageLevel}：{current.stageTitle}
      </p>

      <button
        type="button"
        className={`flashcard ${flipped ? "flipped" : ""}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label="点击翻转卡片"
      >
        <div className="flashcard-inner">
          <div className="flashcard-front">
            <span className="flash-pos">{current.partOfSpeech}</span>
            <h2 className="flash-word">{current.word}</h2>
            {current.phonetic && (
              <p className="flash-phonetic">{current.phonetic}</p>
            )}
            <PronounceButton audioUrl={current.audioUrl} word={current.word} />
            <p className="flash-hint">点击卡片空白处翻转 · 点击按钮听发音</p>
          </div>
          <div className="flashcard-back">
            <p className="flash-meaning">{current.meaningZh}</p>
            {current.meaningEn && (
              <p className="flash-meaning-en">{current.meaningEn}</p>
            )}
            <BreakdownView breakdown={current.breakdown} />
            {current.collocations && (
              <p className="flash-colloc">搭配：{current.collocations}</p>
            )}
            {current.example && (
              <div className="flash-example-block">
                <p className="flash-example">{current.example}</p>
                {current.exampleZh && (
                  <p className="flash-example-zh">{current.exampleZh}</p>
                )}
                {current.exampleAudioUrl && (
                  <PronounceButton
                    audioUrl={current.exampleAudioUrl}
                    word={current.example}
                    label="听例句"
                    className="flash-speak-btn flash-speak-btn-example"
                  />
                )}
              </div>
            )}
            <PronounceButton
              audioUrl={current.audioUrl}
              word={current.word}
              className="flash-speak-btn flash-speak-btn-back"
            />
            <span className={`badge badge-${statusClass(current.status)}`}>
              {statusLabel(current.status)}
            </span>
          </div>
        </div>
      </button>

      <div className="flash-actions">
        <button type="button" className="btn btn-ghost" onClick={goPrev}>
          ← 上一张
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setStatus("LEARNING")}
        >
          还需复习
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setStatus("MASTERED")}
        >
          已掌握
        </button>
        <button type="button" className="btn btn-ghost" onClick={goNext}>
          下一张 →
        </button>
      </div>

      <p style={{ textAlign: "center", marginTop: "1rem", fontSize: "0.8rem", color: "var(--muted)" }}>
        正面听单词 · 背面可听例句 · 查看词根拆分
      </p>
    </div>
  );
}

function statusLabel(s: string) {
  if (s === "MASTERED") return "已掌握";
  if (s === "LEARNING") return "复习中";
  return "未标记";
}

function statusClass(s: string) {
  if (s === "MASTERED") return "success";
  if (s === "LEARNING") return "muted";
  return "muted";
}
