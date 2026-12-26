/**
 * Measures the disease check on labelled photos it was not tuned on: npm run eval
 *
 * Sends every photo in photos.json through the app's own code to Gemini. Needs
 * GOOGLE_GENAI_API_KEY in .env.local, and uses one Gemini call per photo.
 * EVAL_LIMIT=5 tries a few photos first. EVAL_PAUSE_MS is the wait between calls.
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect, it, vi } from 'vitest';
import list from './photos.json';
import { score, type Answer } from './score';

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));

const env = path.resolve(__dirname, '../.env.local');
if (fs.existsSync(env)) process.loadEnvFile(env);
Object.assign(process.env, { AI_REQUIRE_SIGN_IN: 'false', AI_ENABLED: 'true', AI_RATE_LIMIT_PER_HOUR: '1000', AI_DAILY_CAP: '1000' });
delete process.env.UPSTASH_REDIS_REST_URL;

const pause = Number(process.env.EVAL_PAUSE_MS ?? 6_500);
const raw = `https://raw.githubusercontent.com/pratikkayal/PlantDoc-Dataset/${list.commit}/`;

it('checks every photo and writes the result', { timeout: 30 * 60_000 }, async () => {
  expect(process.env.GOOGLE_GENAI_API_KEY, 'Put GOOGLE_GENAI_API_KEY in .env.local').toBeTruthy();
  const { detectPlantDisease } = await import('@/ai/flows/detect-plant-disease');
  const { geminiModel } = await import('@/ai/gemini');
  const answers: Answer[] = [];
  for (const photo of list.photos.slice(0, Number(process.env.EVAL_LIMIT) || undefined)) {
    const response = await fetch(raw + photo.file.split('/').map(encodeURIComponent).join('/'));
    if (!response.ok) throw new Error(`Could not download ${photo.file}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const type = bytes[0] === 0x89 ? 'png' : 'jpeg';
    const answer = await detectPlantDisease({ photoUrl: `data:image/${type};base64,${bytes.toString('base64')}` });
    answers.push({ ...photo, answer });
    console.log(`${answers.length}. ${photo.file.split('/')[1]} -> ${answer.failed ? 'not checked' : answer.diseaseName || 'no problem'}`);
    await new Promise((done) => setTimeout(done, pause));
  }
  const report = {
    date: new Date().toISOString().slice(0, 10),
    model: geminiModel(),
    result: score(answers),
    answers: answers.map(({ file, answer }) => ({ file, plant: answer.detectedPlant, problem: answer.diseaseName, confidence: answer.confidence, failed: answer.failed })),
  };
  // A short try-out is not a result, so it is shown but not saved.
  if (answers.length === list.photos.length) fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(report, null, 1) + '\n');
  console.log(JSON.stringify(report.result, null, 1));
});
