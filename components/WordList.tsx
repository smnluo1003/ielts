"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type WordListItem = {
  word: string;
  pos: string;
  meaningZh: string;
  example: string;
  exampleZh?: string | null;
  collocations?: string | null;
  stageLevel: number;
  stageTitle: string;
};

type WordListProps = {
  words: WordListItem[];
  totalCount: number;
  stageCount: number;
};

export function WordList({ words, totalCount, stageCount }: WordListProps) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("all");

  const stages = useMemo(() => {
    const map = new Map<number, string>();
    for (const w of words) map.set(w.stageLevel, w.stageTitle);
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [words]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (stage !== "all" && w.stageLevel !== Number(stage)) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaningZh.includes(q) ||
        w.example.toLowerCase().includes(q)
      );
    });
  }, [words, query, stage]);

  return (
    <div>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "center",
          }}
        >
          <input
            className="input"
            style={{ flex: "1 1 200px" }}
            placeholder="搜索单词、中文释义或例句…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="input"
            style={{ width: "auto", minWidth: 160 }}
            value={stage}
            onChange={(e) => setStage(e.target.value)}
          >
            <option value="all">全部阶段 ({stageCount})</option>
            {stages.map(([level, title]) => (
              <option key={level} value={String(level)}>
                阶段 {level} · {title}
              </option>
            ))}
          </select>
        </div>
        <p style={{ marginTop: "0.75rem", fontSize: "0.85rem", color: "var(--muted)" }}>
          显示 {filtered.length} / {totalCount} 词
        </p>
      </div>

      <div className="wordlist-table-wrap card" style={{ padding: 0, overflow: "auto" }}>
        <table className="wordlist-table">
          <thead>
            <tr>
              <th>阶段</th>
              <th>单词</th>
              <th>词性</th>
              <th>释义</th>
              <th>例句</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((w, i) => (
              <tr key={`${w.stageLevel}-${w.word}-${i}`}>
                <td>
                  <span className="badge badge-muted">{w.stageLevel}</span>
                </td>
                <td>
                  <strong>{w.word}</strong>
                  {w.collocations && (
                    <div className="wordlist-colloc">{w.collocations}</div>
                  )}
                </td>
                <td>{w.pos}</td>
                <td>{w.meaningZh}</td>
                <td style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
                  <div>{w.example}</div>
                  {w.exampleZh && (
                    <div style={{ marginTop: "0.25rem", color: "var(--success)" }}>
                      {w.exampleZh}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p style={{ padding: "2rem", textAlign: "center", color: "var(--muted)" }}>
            没有匹配的词汇
          </p>
        )}
      </div>

      <div style={{ marginTop: "1rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <Link href="/learn/vocabulary/flashcards" className="btn btn-primary">
          闪卡记忆
        </Link>
        <Link href="/learn/vocabulary" className="btn btn-secondary">
          进阶课程
        </Link>
      </div>
    </div>
  );
}
