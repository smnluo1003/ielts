export function dictationAudioSlug(level: number, order: number): string {
  return `l${level}-s${order}`;
}

export function dictationAudioUrl(slug: string): string {
  return `/audio/dictation/${slug}.mp3`;
}
