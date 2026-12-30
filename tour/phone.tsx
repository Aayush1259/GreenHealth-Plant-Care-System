// The phone: the app's real pages, with a small router in place of Next.js.
import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '@/app/globals.css';
import './phone.css';
import Home from '@/app/page';
import Activities from '@/app/activities/page';
import Disease from '@/app/disease/page';
import Garden from '@/app/garden/page';
import Identify from '@/app/identify/page';
import Install from '@/app/install/page';
import Profile from '@/app/profile/page';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/contexts/AuthContext';
import { startGallery } from './stand-ins/gallery';
import { currentPath, onPath } from './stand-ins/next';

const PAGES: Record<string, () => React.ReactNode> = {
  '/': Home,
  '/activities': Activities,
  '/disease': Disease,
  '/garden': Garden,
  '/identify': Identify,
  '/install': Install,
  '/profile': Profile,
};

function SignedOut() {
  return (
    <p className="p-8 text-center text-sm">
      Sign-in is not part of this tour. <a className="text-primary underline" href="phone.html">Start again</a>
    </p>
  );
}

function Phone() {
  const path = useSyncExternalStore(onPath, currentPath);
  const Page = PAGES[path] ?? SignedOut;
  return (
    <AuthProvider>
      <Page key={path} />
      <Toaster />
    </AuthProvider>
  );
}

// The install page looks at the browser to decide which steps to show.
const BROWSERS: Record<string, string> = {
  android: 'Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1',
  computer: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36',
};
const asked = new URLSearchParams(location.search);
const browser = BROWSERS[asked.get('device') ?? 'android'];
Object.defineProperty(navigator, 'userAgent', { get: () => browser });
document.documentElement.classList.toggle('installed', asked.has('installed'));

sessionStorage.removeItem('identify');
startGallery();
createRoot(document.getElementById('app')!).render(<Phone />);
