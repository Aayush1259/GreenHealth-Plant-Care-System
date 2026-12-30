'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { Camera, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { drawPhoto, readPhoto } from '@/lib/photo';

interface PhotoPickerProps {
  photo: string;
  onPhoto: (photo: string) => void;
  /** Shown in the frame until there is a photo. */
  placeholder: ReactNode;
  samples?: string[];
  disabled?: boolean;
  className?: string;
  frameClassName?: string;
  children?: ReactNode;
}

/** Take a photo, choose one, or use a sample. The photo stays in the browser until the page uses it. */
export function PhotoPicker({ photo, onPhoto, placeholder, samples = [], disabled, className, frameClassName, children }: PhotoPickerProps) {
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!cameraOn) return;
    let stream: MediaStream | undefined;
    let closed = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } });
        if (closed) return stream.getTracks().forEach((t) => t.stop());
        if (video.current) video.current.srcObject = stream;
      } catch {
        if (closed) return;
        setCameraOn(false);
        toast({
          variant: 'destructive',
          title: 'Camera not available',
          description: 'Allow the camera in your browser settings, or choose a photo instead.',
        });
      }
    })();
    return () => {
      closed = true;
      setReady(false);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [cameraOn, toast]);

  const choose = async (file?: File) => {
    if (!file) return;
    try {
      onPhoto(await readPhoto(file));
    } catch (error) {
      toast({ variant: 'destructive', title: 'Photo not added', description: (error as Error).message });
    }
  };

  const capture = () => {
    if (!video.current) return;
    onPhoto(drawPhoto(video.current, video.current.videoWidth, video.current.videoHeight));
    setCameraOn(false);
  };

  return (
    <div className={cn('hinge-gap grid gap-4 md:grid-cols-2 md:gap-6', className)}>
      <div className={cn('relative h-60 w-full overflow-hidden rounded-lg bg-muted/30 md:h-96', cameraOn && 'bg-black', frameClassName)}>
        {cameraOn ? (
          <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)} aria-label="Camera view" className="h-full w-full object-contain" />
        ) : photo ? (
          <Image src={photo} alt="Your plant photo" fill priority className="object-contain" sizes="(max-width: 768px) 100vw, 500px" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center">{placeholder}</div>
        )}
      </div>

      <div className="min-w-0 space-y-4 self-center">
        <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(11rem,1fr))]">
          {cameraOn ? (
            <>
              <Button type="button" className="p-6" onClick={capture} disabled={!ready}>
                <Camera className="mr-2 h-5 w-5" /> Capture Photo
              </Button>
              <Button type="button" variant="outline" className="p-6" onClick={() => setCameraOn(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" className="p-6" onClick={() => setCameraOn(true)} disabled={disabled}>
                <Camera className="mr-2 h-5 w-5 text-primary" /> Take Photo
              </Button>
              <Button type="button" variant="outline" className="p-6" onClick={() => fileInput.current?.click()} disabled={disabled}>
                <ImagePlus className="mr-2 h-5 w-5 text-primary" /> Choose from Gallery
              </Button>
            </>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          aria-label="Choose a photo"
          className="hidden"
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = ''; // so the same photo can be chosen again
          }}
        />

        {samples.length > 0 && (
          <div>
            <p className="mb-3 text-center text-sm text-muted-foreground">Or try with a sample:</p>
            <div className="flex justify-center gap-4">
              {samples.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Use sample photo ${i + 1}`}
                  aria-pressed={photo === src}
                  disabled={disabled}
                  onClick={() => {
                    setCameraOn(false);
                    onPhoto(src);
                  }}
                  className={cn(
                    'relative aspect-square w-24 overflow-hidden rounded-md border transition-all hover:border-primary hover:shadow-md',
                    photo === src && 'ring-2 ring-primary ring-offset-2',
                  )}
                >
                  <Image src={src} alt="" fill className="object-cover" sizes="96px" />
                </button>
              ))}
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
