/** 将单词/词组转为音频文件名 slug */
export function audioSlug(word: string): string {
  return (
    word
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "word"
  );
}

export function audioUrlForWord(word: string): string {
  return `/audio/vocab/${audioSlug(word)}.mp3`;
}
