import { orphanFiles } from '../photoFiles';
import { GEMS, photoDue, photoGems, photoTimeline, type Plant } from '../plants';

const plant = (days: string[]): Plant => ({
  id: 'p1', nickname: 'Monty', type: 'Monstera', emoji: '🌿', waterEvery: 7, feedEvery: 30, adopted: '2026-01-01', care: [], events: [],
  photos: days.map((day, i) => ({ id: `ph${i}`, day, file: `${i}.jpg` })),
});

describe('growth photos', () => {
  test('timeline runs oldest to newest and copes with plants saved before photos existed', () => {
    expect(photoTimeline(plant(['2026-03-01', '2026-01-05', '2026-03-01'])).map((p) => p.id)).toEqual(['ph1', 'ph0', 'ph2']);
    const { photos: _none, ...old } = plant([]);
    expect(photoTimeline(old)).toEqual([]);
  });
  test('asks for a photo at the start and then monthly', () => {
    expect(photoDue(plant([]), '2026-01-01')).toBe(true);
    expect(photoDue(plant(['2026-01-01']), '2026-01-30')).toBe(false);
    expect(photoDue(plant(['2026-01-01']), '2026-01-31')).toBe(true);
  });
  test('gems at most once a week', () => {
    expect(photoGems(plant([]), '2026-01-01')).toBe(GEMS.photo);
    expect(photoGems(plant(['2026-01-01']), '2026-01-07')).toBe(0);
    expect(photoGems(plant(['2026-01-01']), '2026-01-08')).toBe(GEMS.photo);
  });
});

describe('tidying photo files', () => {
  const saved = (plants: unknown) => JSON.stringify({ state: { plants }, version: 1 });
  test('finds files no plant uses', () => {
    expect(orphanFiles(['0.jpg', 'old.jpg'], saved([plant(['2026-01-01'])]))).toEqual(['old.jpg']);
    expect(orphanFiles(['0.jpg'], saved([]))).toEqual(['0.jpg']);
  });
  test('never deletes when the garden is missing or unreadable', () => {
    for (const bad of [null, '', '{oops', '{}', saved(undefined)]) expect(orphanFiles(['0.jpg'], bad)).toEqual([]);
  });
});
