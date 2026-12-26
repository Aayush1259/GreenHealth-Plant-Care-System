import { describe, expect, it } from 'vitest';
import { samePlant, score, type Answer } from './score';
import photos from './photos.json';

const row = (healthy: boolean, answer: Partial<Answer['answer']>): Answer => ({
  file: 'x.jpg',
  plant: 'corn',
  healthy,
  answer: { diseaseDetected: false, diseaseName: '', detectedPlant: 'Maize (Zea mays)', ...answer },
});

describe('accuracy scoring', () => {
  it('counts each kind of right and wrong answer', () => {
    const result = score([
      row(false, { diseaseDetected: true }),
      row(false, {}),
      row(false, { failed: true }),
      row(true, {}),
      row(true, { diseaseDetected: true, detectedPlant: 'Tomato' }),
    ]);
    expect(result).toEqual({
      sickPlantsFlagged: { right: 1, of: 3 },
      sickPlantsCalledHealthy: { right: 1, of: 3 },
      healthyPlantsLeftAlone: { right: 1, of: 2 },
      plantNamedRight: { right: 3, of: 5 },
      notChecked: { right: 1, of: 5 },
    });
  });

  it('accepts other correct names, not other plants', () => {
    expect(samePlant('pepper', 'Capsicum annuum')).toBe(true);
    expect(samePlant('peach', 'Prunus avium')).toBe(false);
    expect(samePlant('tomato', undefined)).toBe(false);
  });

  it('uses a fixed list with sick and healthy plants', () => {
    expect(photos.photos.filter((p) => p.healthy).length).toBeGreaterThan(15);
    expect(photos.photos.filter((p) => !p.healthy).length).toBeGreaterThan(30);
    expect(new Set(photos.photos.map((p) => p.file)).size).toBe(photos.photos.length);
  });
});
