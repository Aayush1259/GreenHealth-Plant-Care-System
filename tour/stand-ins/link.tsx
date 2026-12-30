import type { AnchorHTMLAttributes } from 'react';
import { useRouter } from './next';

export default function Link({ href = '/', ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const router = useRouter();
  return <a {...rest} href={href} onClick={(event) => { event.preventDefault(); router.push(href); }} />;
}
