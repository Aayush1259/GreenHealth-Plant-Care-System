// Builds the tour page. The phone in it is the app's own screens from src/, not a copy.
// Only the outside services (Firebase, Gemini, Cloudinary) and Next.js are swapped, in stand-ins/.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwind from 'tailwindcss';
import loadConfig from 'tailwindcss/loadConfig.js';
import { defineConfig, transformWithOxc } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const app = loadConfig(path.join(root, 'tailwind.config.ts'));
const standIn = (name) => path.join(here, 'stand-ins', name);
const swaps = {
  'next/navigation': 'next.tsx',
  'next/image': 'image.tsx',
  'next/link': 'link.tsx',
  'firebase/auth': 'auth.ts',
  'firebase/firestore': 'firestore.ts',
  '@/lib/firebase': 'firebase.ts',
  '@/ai/flows/identify-plant': 'answers.ts',
  '@/ai/flows/detect-plant-disease': 'answers.ts',
  '@/lib/cloudinary-client': 'uploads.ts',
  '@/lib/notifications': 'notifications.ts',
};

const jsx = { runtime: 'automatic' };

export default defineConfig({
  root: here,
  base: './',
  publicDir: path.join(here, 'public'),
  plugins: [{
    name: 'jsx-in-js-files',
    enforce: 'pre',
    transform: (code, id) => (/[\\/]src[\\/].*\.js$/.test(id) ? transformWithOxc(code, id, { lang: 'jsx', jsx }) : null),
  }],
  oxc: { jsx },
  resolve: {
    alias: [
      ...Object.entries(swaps).map(([find, file]) => ({ find: new RegExp(`^${find}$`), replacement: standIn(file) })),
      { find: '@', replacement: path.join(root, 'src') },
    ],
  },
  css: { postcss: { plugins: [tailwind({ ...app, content: [path.join(root, 'src/**/*.{js,ts,jsx,tsx}').replaceAll('\\', '/')] })] } },
  build: {
    outDir: path.join(here, 'dist'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      onwarn: (warning, warn) => warning.code !== 'MODULE_LEVEL_DIRECTIVE' && warn(warning),
      input: [path.join(here, 'index.html'), path.join(here, 'phone.html')],
    },
  },
});
