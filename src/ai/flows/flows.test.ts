import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.9' }) }));

const askAboutImage = vi.fn();
vi.mock('@/ai/gemini', () => ({ askAboutImage: (...args: unknown[]) => askAboutImage(...args) }));

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';

beforeEach(() => {
  askAboutImage.mockReset();
  vi.resetModules();
});

describe('identifyPlant', () => {
  it('returns the model answer with every field filled', async () => {
    askAboutImage.mockResolvedValue({ commonName: 'Monstera', scientificName: 'Monstera deliciosa', careTips: '- Bright, indirect light' });
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: photo });
    expect(out.commonName).toBe('Monstera');
    expect(out.lifespan).toBe('');
  });

  it('refuses links to other sites without calling Gemini', async () => {
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: 'https://evil.example/x.jpg' });
    expect(out.commonName).toBe('Photo not analysed');
    expect(askAboutImage).not.toHaveBeenCalled();
  });

  it('returns a friendly fallback when Gemini fails', async () => {
    askAboutImage.mockRejectedValue(new Error('quota exceeded'));
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: photo });
    expect(out.commonName).toBe('Unknown Plant');
    expect(out.careTips).toMatch(/try again/i);
    expect(JSON.stringify(out)).not.toContain('quota');
  });
});

describe('detectPlantDisease', () => {
  it('never makes up a confidence score', async () => {
    askAboutImage.mockResolvedValue({ diseaseDetected: true, diseaseName: 'Powdery mildew', detectedPlant: 'Rose', quickSummary: 'Medium urgency', plantCondition: 'Stressed' });
    const { detectPlantDisease } = await import('./detect-plant-disease');
    const out = await detectPlantDisease({ photoUrl: photo });
    expect(out.diseaseDetected).toBe(true);
    expect(out.confidence).toBeUndefined();
  });

  it('keeps a real confidence score and drops impossible ones', async () => {
    askAboutImage.mockResolvedValueOnce({ diseaseDetected: false, confidence: 72, detectedPlant: 'Fern', quickSummary: 'Healthy', plantCondition: 'Good' });
    const { detectPlantDisease } = await import('./detect-plant-disease');
    expect((await detectPlantDisease({ photoUrl: photo })).confidence).toBe(72);
    askAboutImage.mockResolvedValueOnce({ diseaseDetected: false, confidence: 640, detectedPlant: 'Fern', quickSummary: 'Healthy', plantCondition: 'Good' });
    expect((await detectPlantDisease({ photoUrl: photo })).confidence).toBeUndefined();
  });

  it('does not report a disease without a name', async () => {
    askAboutImage.mockResolvedValue({ diseaseDetected: true, diseaseName: '', detectedPlant: 'Basil', quickSummary: 'x', plantCondition: 'y' });
    const { detectPlantDisease } = await import('./detect-plant-disease');
    expect((await detectPlantDisease({ photoUrl: photo })).diseaseDetected).toBe(false);
  });

  it('refuses internal addresses without calling Gemini', async () => {
    const { detectPlantDisease } = await import('./detect-plant-disease');
    const out = await detectPlantDisease({ photoUrl: 'https://169.254.169.254/latest/meta-data' });
    expect(out.plantCondition).toBe('Not analysed');
    expect(askAboutImage).not.toHaveBeenCalled();
  });
});
