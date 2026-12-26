import type { DetectPlantDiseaseOutput } from '@/ai/flows/detect-plant-disease';

export interface Photo {
  file: string;
  plant: string;
  healthy: boolean;
}
export type Answer = Photo & { answer: DetectPlantDiseaseOutput };

// Other names an answer may correctly use for the same plant.
const NAMES: Record<string, string[]> = {
  corn: ['corn', 'maize', 'zea mays'],
  soybean: ['soybean', 'soya', 'glycine max'],
  grape: ['grape', 'vitis'],
  pepper: ['pepper', 'capsicum'],
  apple: ['apple', 'malus'],
  cherry: ['cherry', 'prunus avium', 'prunus cerasus'],
  peach: ['peach', 'prunus persica'],
  raspberry: ['raspberry', 'rubus idaeus'],
  squash: ['squash', 'zucchini', 'courgette', 'pumpkin', 'cucurbita'],
  blueberry: ['blueberry', 'vaccinium'],
};

export const samePlant = (expected: string, answer = '') =>
  (NAMES[expected] ?? [expected]).some((name) => answer.toLowerCase().includes(name));

const share = (part: Answer[], of: Answer[]) => ({ right: part.length, of: of.length });

/** A photo the app refused counts as a miss in every line, so refusing cannot raise the score. */
export function score(answers: Answer[]) {
  const checked = answers.filter((a) => !a.answer.failed);
  const sick = answers.filter((a) => !a.healthy);
  const healthy = answers.filter((a) => a.healthy);
  return {
    sickPlantsFlagged: share(sick.filter((a) => checked.includes(a) && a.answer.diseaseDetected), sick),
    sickPlantsCalledHealthy: share(sick.filter((a) => checked.includes(a) && !a.answer.diseaseDetected), sick),
    healthyPlantsLeftAlone: share(healthy.filter((a) => checked.includes(a) && !a.answer.diseaseDetected), healthy),
    plantNamedRight: share(answers.filter((a) => checked.includes(a) && samePlant(a.plant, a.answer.detectedPlant)), answers),
    notChecked: share(answers.filter((a) => a.answer.failed), answers),
  };
}
