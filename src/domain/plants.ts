// Thirsty: care schedules, the in-app plant health meter, gems and milestones.
// Health is a game meter about the app's reminders, never a claim about the real plant.
import { diffDays, type DayKey } from '@/kit/dates';

export type Preset = { type: string; emoji: string; waterEvery: number; feedEvery: number; tip: string };

// General starting points for indoor plants; people adjust them to their home.
export const PRESETS: Preset[] = [
  { type: 'Pothos', emoji: '🌿', waterEvery: 7, feedEvery: 30, tip: 'Water when the top few cm of soil are dry.' },
  { type: 'Monstera', emoji: '🌿', waterEvery: 7, feedEvery: 30, tip: 'Likes bright, indirect light.' },
  { type: 'Snake plant', emoji: '🌵', waterEvery: 14, feedEvery: 60, tip: 'Happy to be ignored. Less water in winter.' },
  { type: 'Spider plant', emoji: '🕷️', waterEvery: 7, feedEvery: 30, tip: 'Babies on runners can be potted up.' },
  { type: 'Peace lily', emoji: '🤍', waterEvery: 6, feedEvery: 45, tip: 'Droops dramatically when thirsty.' },
  { type: 'Cactus or succulent', emoji: '🌵', waterEvery: 21, feedEvery: 90, tip: 'Soak, then let it dry out completely.' },
  { type: 'Fern', emoji: '🌱', waterEvery: 4, feedEvery: 30, tip: 'Likes humidity: bathrooms are great.' },
  { type: 'Herbs', emoji: '🌿', waterEvery: 3, feedEvery: 21, tip: 'A sunny windowsill and regular trims.' },
  { type: 'Other', emoji: '🌿', waterEvery: 7, feedEvery: 30, tip: 'Start weekly and adjust.' },
];

export type CareKind = 'water' | 'feed';
export type Care = { day: DayKey; kind: CareKind };
export type Event = { day: DayKey; kind: 'new-leaf' | 'repotted' };

/** One growth photo. `file` is a name inside the app's photo folder, never a full path (those change). */
export type Photo = { id: string; day: DayKey; file: string };

export type Plant = {
  id: string;
  nickname: string;
  type: string;
  emoji: string;
  waterEvery: number;
  /** Winter (November–February) watering interval, from the plant library. */
  winterWaterEvery?: number;
  feedEvery: number;
  adopted: DayKey;
  /** Id in the plant library (content/plants.json), if the plant came from it. */
  libraryId?: string;
  plays?: { day: DayKey; kind: string }[];
  care: Care[];
  events: Event[];
  revivedOn?: DayKey;
  photos?: Photo[];
};

export function lastCare(p: Plant, kind: CareKind): DayKey | null {
  let last: DayKey | null = null;
  for (const c of p.care) if (c.kind === kind && (!last || c.day > last)) last = c.day;
  return last;
}

export function isWinter(day: DayKey) {
  const m = Number(day.slice(5, 7));
  return m === 11 || m === 12 || m === 1 || m === 2;
}

/** Watering slows in winter when the library knows the plant's winter rhythm. Feeding pauses if it's 0. */
export function intervalFor(p: Plant, kind: CareKind, today: DayKey): number {
  if (kind === 'feed') return p.feedEvery > 0 ? p.feedEvery : 9999;
  return isWinter(today) && p.winterWaterEvery ? p.winterWaterEvery : p.waterEvery;
}

/** Days until the next watering (negative = overdue). Counts from adoption if never watered. */
export function dueIn(p: Plant, kind: CareKind, today: DayKey): number {
  const candidates = [lastCare(p, kind), kind === 'water' ? p.revivedOn : undefined, p.adopted].filter(Boolean) as DayKey[];
  const from = candidates.reduce((a, b) => (b > a ? b : a));
  return intervalFor(p, kind, today) - diffDays(from, today);
}

/** In-app health 0–100: full until a watering is overdue, then −25 a day. Revived plants restart at full. */
export function health(p: Plant, today: DayKey): number {
  const d = dueIn(p, 'water', today);
  if (d >= 0) return 100;
  return Math.max(0, 100 + d * 25);
}

/** Watered again too soon (within a third of the interval)? Cue the snorkel. */
export function overWatering(p: Plant, today: DayKey): boolean {
  const last = lastCare(p, 'water');
  return !!last && diffDays(last, today) < Math.max(1, Math.floor(p.waterEvery / 3));
}

export const GEMS = { onTime: 2, late: 1, milestone: 5, photo: 2, reviveCost: 10, freezeCost: 6 };

/** Gems for a care action: on-time care earns more, but late care still earns something. */
export function gemsFor(p: Plant, kind: CareKind, today: DayKey): number {
  return dueIn(p, kind, today) >= -1 ? GEMS.onTime : GEMS.late;
}

/** Free growth photos per plant. Premium: as many as you like, and the time-lapse. */
export const FREE_PHOTOS = 3;
const PHOTO_EVERY = 30;

/** Oldest first; photos from the same day keep the order they were added in. */
export function photoTimeline(p: Plant): Photo[] {
  return [...(p.photos ?? [])].sort((a, b) => a.day.localeCompare(b.day));
}

/** A month since the last photo (or none yet). */
export function photoDue(p: Plant, today: DayKey): boolean {
  const last = photoTimeline(p).at(-1);
  return !last || diffDays(last.day, today) >= PHOTO_EVERY;
}

/** Photos earn gems at most once a week per plant, so snapping away can't farm them. */
export function photoGems(p: Plant, today: DayKey): number {
  const last = photoTimeline(p).at(-1);
  return !last || diffDays(last.day, today) >= 7 ? GEMS.photo : 0;
}

export type Milestone = { id: string; label: string; emoji: string; reached: DayKey | null };

export function milestones(p: Plant, today: DayKey): Milestone[] {
  const age = diffDays(p.adopted, today);
  const at = (days: number) => (age >= days ? p.adopted : null);
  const leaf = p.events.find((e) => e.kind === 'new-leaf');
  const repot = p.events.find((e) => e.kind === 'repotted');
  return [
    { id: 'week', label: 'First week together', emoji: '🌱', reached: at(7) },
    { id: 'leaf', label: 'First new leaf', emoji: '🍃', reached: leaf?.day ?? null },
    { id: 'month', label: 'One month', emoji: '📅', reached: at(30) },
    { id: 'repot', label: 'Repotted', emoji: '🌿', reached: repot?.day ?? null },
    { id: 'half', label: 'Six months', emoji: '🌿', reached: at(182) },
    { id: 'year', label: 'One year together', emoji: '🎂', reached: at(365) },
  ];
}

export function plantError(p: { nickname: string; waterEvery: number; feedEvery: number }): string | null {
  if (!p.nickname.trim()) return 'Every plant deserves a name.';
  if (!Number.isInteger(p.waterEvery) || p.waterEvery < 1 || p.waterEvery > 60) return 'Watering every 1 to 60 days.';
  if (!Number.isInteger(p.feedEvery) || (p.feedEvery !== 0 && (p.feedEvery < 7 || p.feedEvery > 180))) return 'Feeding every 7 to 180 days (or 0 for never).';
  return null;
}
