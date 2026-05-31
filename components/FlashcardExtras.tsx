"use client";

import { useRef, useState } from "react";
import type { WordBreakdown } from "@/lib/word-breakdown";

type PronounceButtonProps = {
  audioUrl: string;
  word: string;
  label?: string;
  className?: string;
};

export function PronounceButton({
  audioUrl,
  word,
  label = "听发音",
  className = "flash-speak-btn",
}: PronounceButtonProps) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function speakFallback() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = "en-GB";
    u.rate = 0.9;
    setPlaying(true);
    u.onend = () => setPlaying(false);
    u.onerror = () => setPlaying(false);
    window.speechSynthesis.speak(u);
  }

  function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    setPlaying(true);

    audio.onended = () => {
      setPlaying(false);
      audioRef.current = null;
    };
    audio.onerror = () => {
      setPlaying(false);
      audioRef.current = null;
      speakFallback();
    };

    audio.play().catch(() => {
      setPlaying(false);
      speakFallback();
    });
  }

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      aria-label={label}
      title={label}
    >
      {playing ? "🔊 播放中…" : `🔊 ${label}`}
    </button>
  );
}

type BreakdownViewProps = {
  breakdown: WordBreakdown | null;
};

export function BreakdownView({ breakdown }: BreakdownViewProps) {
  if (!breakdown || breakdown.parts.length === 0) return null;

  return (
    <div className="flash-breakdown">
      <p className="flash-breakdown-title">拆分讲解</p>
      <ul className="flash-breakdown-list">
        {breakdown.parts.map((p, i) => (
          <li key={`${p.part}-${i}`}>
            <span className="flash-breakdown-part">{p.part}</span>
            <span className="flash-breakdown-meaning">{p.meaning}</span>
          </li>
        ))}
      </ul>
      <p className="flash-breakdown-summary">{breakdown.summary}</p>
    </div>
  );
}
