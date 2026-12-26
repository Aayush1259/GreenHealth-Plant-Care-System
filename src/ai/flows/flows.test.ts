import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.9' }) }));

const askAboutImage = vi.fn();
vi.mock('@/ai/gemini', () => ({ askAboutImage: (...args: unknown[]) => askAboutImage(...args) }));

// Accept only one token, as if Google had signed it for our project.
vi.mock('@/ai/auth', () => ({
  verifyIdToken: async (token: string) => {
    if (token !== 'good-token') throw new Error('invalid signature');
    return { uid: 'user-1', anonymous: true };
  },
}));

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';

beforeEach(() => {
  askAboutImage.mockReset();
  vi.resetModules();
});

describe('identifyPlant', () => {
  it('returns the model answer with every field filled', async () => {
    askAboutImage.mockResolvedValue({ commonName: 'Monstera', scientificName: 'Monstera deliciosa', careTips: '- Bright, indirect light' });
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: photo, idToken: 'good-token' });
    expect(out.commonName).toBe('Monstera');
    expect(out.failed).toBeUndefined();
    expect(out.lifespan).toBe('');
  });

  it('refuses links to other sites without calling Gemini', async () => {
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: 'https://evil.example/x.jpg', idToken: 'good-token' });
    expect(out.failed).toBe(true);
    expect(out.commonName).toBe('Photo not analysed');
    expect(askAboutImage).not.toHaveBeenCalled();
  });

  it('returns a friendly fallback when Gemini fails', async () => {
    askAboutImage.mockRejectedValue(new Error('quota exceeded'));
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: photo, idToken: 'good-token' });
    expect(out.commonName).toBe('Unknown Plant');
    expect(out.failed).toBe(true);
    expect(out.careTips).toMatch(/try again/i);
    expect(JSON.stringify(out)).not.toContain('quota');
  });
});

describe('detectPlantDisease', () => {
  it('never makes up a confidence score', async () => {
    askAboutImage.mockResolvedValue({ photoIsClear: true, diseaseDetected: true, diseaseName: 'Powdery mildew', detectedPlant: 'Rose', quickSummary: 'Medium urgency', plantCondition: 'Stressed' });
    const { detectPlantDisease } = await import('./detect-plant-disease');
    const out = await detectPlantDisease({ photoUrl: photo, idToken: 'good-token' });
    expect(out.diseaseDetected).toBe(true);
    expect(out.confidence).toBeUndefined();
  });

  it('keeps a real confidence score and drops impossible ones', async () => {
    askAboutImage.mockResolvedValueOnce({ photoIsClear: true, diseaseDetected: false, confidence: 72, detectedPlant: 'Fern', quickSummary: 'Healthy', plantCondition: 'Good' });
    const { detectPlantDisease } = await import('./detect-plant-disease');
    expect((await detectPlantDisease({ photoUrl: photo, idToken: 'good-token' })).confidence).toBe(72);
    askAboutImage.mockResolvedValueOnce({ photoIsClear: true, diseaseDetected: false, confidence: 640, detectedPlant: 'Fern', quickSummary: 'Healthy', plantCondition: 'Good' });
    expect((await detectPlantDisease({ photoUrl: photo, idToken: 'good-token' })).confidence).toBeUndefined();
  });

  it('still reports a problem the model saw but did not name', async () => {
    askAboutImage.mockResolvedValue({ photoIsClear: true, diseaseDetected: true, diseaseName: '', detectedPlant: 'Basil', quickSummary: 'x', plantCondition: 'y' });
    const { detectPlantDisease } = await import('./detect-plant-disease');
    const out = await detectPlantDisease({ photoUrl: photo, idToken: 'good-token' });
    expect(out).toMatchObject({ diseaseDetected: true, diseaseName: 'A problem we could not name' });
  });

  it.each([
    ['a photo that is not clear', { photoIsClear: false, diseaseDetected: false, quickSummary: 'This is a photo of a dog.' }],
    ['no answer about disease', { photoIsClear: true, detectedPlant: 'Rose' }],
    ['a word instead of yes or no', { photoIsClear: true, diseaseDetected: 'maybe', detectedPlant: 'Rose' }],
    ['an empty answer', {}],
  ])('never shows %s as a healthy plant', async (_label, reply) => {
    askAboutImage.mockResolvedValue(reply);
    const { detectPlantDisease } = await import('./detect-plant-disease');
    expect((await detectPlantDisease({ photoUrl: photo, idToken: 'good-token' })).failed).toBe(true);
  });

  it('marks a failed check as failed, never as a healthy plant', async () => {
    askAboutImage.mockRejectedValue(new Error('quota exceeded'));
    const { detectPlantDisease } = await import('./detect-plant-disease');
    expect((await detectPlantDisease({ photoUrl: photo, idToken: 'good-token' })).failed).toBe(true);
  });

  it('refuses internal addresses without calling Gemini', async () => {
    const { detectPlantDisease } = await import('./detect-plant-disease');
    const out = await detectPlantDisease({ photoUrl: 'https://169.254.169.254/latest/meta-data', idToken: 'good-token' });
    expect(out.failed).toBe(true);
    expect(out.plantCondition).toBe('Not analysed');
    expect(askAboutImage).not.toHaveBeenCalled();
  });
});

describe('sign-in checks', () => {
  it('refuses calls without a token, without calling Gemini', async () => {
    const { identifyPlant } = await import('./identify-plant');
    const out = await identifyPlant({ photoUrl: photo });
    expect(out.commonName).toBe('Photo not analysed');
    expect(out.careTips).toMatch(/refresh the page/i);
    expect(askAboutImage).not.toHaveBeenCalled();
  });

  it('refuses forged or expired tokens', async () => {
    const { detectPlantDisease } = await import('./detect-plant-disease');
    const out = await detectPlantDisease({ photoUrl: photo, idToken: 'forged' });
    expect(out.plantCondition).toBe('Not analysed');
    expect(out.quickSummary).toMatch(/session has expired/i);
    expect(askAboutImage).not.toHaveBeenCalled();
  });
});