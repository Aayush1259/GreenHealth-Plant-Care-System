'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Droplets, Heart, Info, Leaf, RotateCcw, Sprout, Sun } from 'lucide-react';

import { identifyPlant, type IdentifyPlantOutput } from '@/ai/flows/identify-plant';
import { BottomNavbar } from '@/components/BottomNavbar';
import { Icons } from '@/components/icons';
import { PhotoPicker } from '@/components/PhotoPicker';
import { SafetyNote } from '@/components/SafetyNote';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getAiToken } from '@/lib/ai-token';
import { recordUserActivity } from '@/services/activity-service';
import { savePlant } from '@/services/garden-service';

const SAMPLES = [
  'https://images.pexels.com/photos/736230/pexels-photo-736230.jpeg?auto=compress&cs=tinysrgb&w=500',
  'https://images.pexels.com/photos/1459495/pexels-photo-1459495.jpeg?auto=compress&cs=tinysrgb&w=500',
  'https://images.pexels.com/photos/1470171/pexels-photo-1470171.jpeg?auto=compress&cs=tinysrgb&w=500',
];

// The last answer is kept for this tab, so looking at another page does not lose it.
const KEY = 'identify';
type Saved = { photo: string; result: IdentifyPlantOutput | null; inGarden: boolean };
const EMPTY: Saved = { photo: '', result: null, inGarden: false };

const lines = (text: string) =>
  text
    .replace(/\*\*/g, '')
    .split('\n')
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean);

export default function IdentifyPlantPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const [{ photo, result, inGarden }, setState] = useState<Saved>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setState(JSON.parse(saved));
    } catch {
      // Nothing usable was saved.
    }
  }, []);

  const update = (next: Saved) => {
    setState(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage is full or off: the answer still shows, it is just not kept.
    }
  };

  const identify = async () => {
    setBusy(true);
    try {
      const answer = await identifyPlant({ photoUrl: photo, idToken: await getAiToken() });
      update({ photo, result: answer, inGarden: false });
      if (!answer.failed && answer.commonName !== 'Unknown Plant') {
        await recordUserActivity(user, {
          type: 'plant_identification',
          title: `Identified ${answer.commonName}`,
          description: `Scientific name: ${answer.scientificName}`,
          iconType: 'leaf',
        });
      }
    } catch (error) {
      console.error('Error identifying plant:', error);
      toast({ variant: 'destructive', title: 'Could not check the photo', description: 'Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  const saveToGarden = async () => {
    if (!result) return;
    if (!user) {
      router.push('/login?next=/identify');
      return;
    }
    setSaving(true);
    try {
      const { photoFailed } = await savePlant(user, { name: result.commonName, species: result.scientificName, photo });
      update({ photo, result, inGarden: true });
      toast({
        title: 'Saved to your garden',
        description: photoFailed ? 'The photo could not be stored, so the plant was saved without it.' : `${result.commonName} is now in My Garden.`,
      });
    } catch (error) {
      console.error('Error saving plant:', error);
      toast({ variant: 'destructive', title: 'Not saved', description: 'The plant could not be saved. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const known = result && !result.failed && result.commonName !== 'Unknown Plant';

  const sections = result
    ? [
        { id: 'overview', icon: Info, title: 'Why this answer', rows: [['', result.detailedAnalysis]] },
        { id: 'care', icon: Heart, title: 'Care tips', rows: [['', result.careTips]] },
        {
          id: 'growing',
          icon: Sun,
          title: 'Light, water and soil',
          rows: [
            ['Light', result.lightRequirements],
            ['Water', result.waterRequirements],
            ['Soil', result.soilPreferences],
            ['Where it grows well', result.suitableLocations],
          ],
        },
        {
          id: 'about',
          icon: Droplets,
          title: 'About this plant',
          rows: [
            ['Growth', result.growthHabit],
            ['Lifespan', result.lifespan],
            ['Wildlife and soil', result.ecosystemImpact],
          ],
        },
      ]
        .map((s) => ({ ...s, rows: s.rows.filter(([, text]) => text) }))
        .filter((s) => s.rows.length > 0)
    : [];

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="flex items-center">
          <Leaf className="mr-2 h-7 w-7 text-primary" />
          <h1 className="text-2xl font-bold text-primary">Plant Identification</h1>
        </div>
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
          <span className="sr-only">Back</span>
        </Button>
      </header>

      <p className="mb-6 text-sm text-muted-foreground">
        Take or choose a photo of any plant to find out what it is and how to care for it.
      </p>

      <Card className="mb-8 overflow-hidden border border-border/30 shadow-sm">
        <CardContent className="p-4 md:p-6">
          <PhotoPicker
            photo={photo}
            onPhoto={(next) => update({ ...EMPTY, photo: next })}
            samples={SAMPLES}
            disabled={busy}
            placeholder={
              <>
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                  <Leaf className="h-8 w-8 text-primary" />
                </div>
                <p className="text-center text-sm font-medium">Your photo will show here</p>
              </>
            }
          >
            <Button onClick={identify} disabled={busy || !photo} className="w-full">
              {busy ? (
                <>
                  <Icons.spinner className="mr-2 h-4 w-4 animate-spin" /> Identifying...
                </>
              ) : (
                'Identify Plant'
              )}
            </Button>
          </PhotoPicker>
        </CardContent>
      </Card>

      <div aria-live="polite">
        {!busy && result && !known && (
          <Alert className="mb-8 border-amber-300 bg-amber-50 text-amber-900">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{result.failed ? 'This photo was not checked' : 'We could not tell what this is'}</AlertTitle>
            <AlertDescription>{result.detailedAnalysis || 'Try a clear, well-lit photo of the leaves.'}</AlertDescription>
          </Alert>
        )}

        {!busy && result && known && (
          <section className="space-y-6" aria-label="Result">
            <Card className="border-green-200 bg-green-50 shadow-sm">
              <CardContent className="p-4 md:p-6">
                <h2 className="text-2xl font-semibold text-green-800">{result.commonName}</h2>
                <p className="mb-4 italic text-green-900/80">{result.scientificName}</p>
                <SafetyNote />
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardContent className="px-4 py-2 md:px-6">
                <Accordion type="multiple" defaultValue={['care']} className="w-full">
                  {sections.map(({ id, icon: Icon, title, rows }) => (
                    <AccordionItem key={id} value={id} className="last:border-b-0">
                      <AccordionTrigger className="text-base font-medium">
                        <span className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-primary" /> {title}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="space-y-3 text-sm">
                        {rows.map(([label, text]) => (
                          <div key={label || id}>
                            {label && <h3 className="font-medium">{label}</h3>}
                            {lines(text).length > 1 ? (
                              <ul className="list-inside list-disc space-y-1">
                                {lines(text).map((line) => (
                                  <li key={line}>{line}</li>
                                ))}
                              </ul>
                            ) : (
                              <p>{lines(text)[0]}</p>
                            )}
                          </div>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button className="flex-1" onClick={inGarden ? () => router.push('/garden') : saveToGarden} disabled={saving}>
                {saving ? <Icons.spinner className="mr-2 h-4 w-4 animate-spin" /> : <Sprout className="mr-2 h-4 w-4" />}
                {inGarden ? 'Open My Garden' : user ? 'Save to My Garden' : 'Sign in to save'}
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  update(EMPTY);
                  window.scrollTo({ top: 0 });
                }}
              >
                <RotateCcw className="mr-2 h-4 w-4" /> Identify Another Plant
              </Button>
            </div>
          </section>
        )}
      </div>

      <BottomNavbar />
    </div>
  );
}
