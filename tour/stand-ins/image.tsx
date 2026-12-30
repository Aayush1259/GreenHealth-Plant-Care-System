// next/image without its server. The app's stock photos are served from this site.
import type { CSSProperties, ImgHTMLAttributes } from 'react';

const id = /photo-(\d+)|photos\/(\d+)/;
export const local = (src: string) => {
  const found = src.startsWith('https://') && id.exec(src);
  return found ? `photos/${found[1] ?? found[2]}.jpg` : src;
};

type Props = ImgHTMLAttributes<HTMLImageElement> & { src: string; fill?: boolean; priority?: boolean; blurDataURL?: string; placeholder?: string };

export default function Image({ src, fill, priority, blurDataURL, placeholder, style, alt = '', sizes, ...rest }: Props) {
  const cover: CSSProperties = fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : {};
  return <img {...rest} src={local(src)} alt={alt} style={{ ...cover, ...style }} />;
}
