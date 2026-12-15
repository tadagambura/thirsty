import type { Plant } from './plants';

/**
 * Photo files no plant uses any more (their plant or photo was removed). `saved` is the garden exactly
 * as stored: if it's missing or unreadable we can't tell, so nothing is ever deleted.
 */
export function orphanFiles(files: string[], saved: string | null): string[] {
  if (!saved) return [];
  try {
    const plants = (JSON.parse(saved) as { state?: { plants?: Plant[] } }).state?.plants;
    if (!Array.isArray(plants)) return [];
    const used = new Set(plants.flatMap((p) => (p.photos ?? []).map((x) => x.file)));
    return files.filter((f) => !used.has(f));
  } catch {
    return [];
  }
}
