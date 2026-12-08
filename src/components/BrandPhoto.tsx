import MediaImage from './MediaImage';
import type { Branding } from '../types/database';

export default function BrandPhoto({ branding, defaultSrc }: { branding: Branding; defaultSrc?: string }) {
  if (!branding.enabled) return null;
  return <MediaImage id={branding.activeBackground} defaultSrc={defaultSrc} alt=""
    className={branding.activeBackground ? 'custom-brand-photo' : undefined}
    style={branding.activeBackground ? {
      opacity: branding.opacity * (1 - branding.overlay),
      filter: `blur(${branding.blur}px)`, objectPosition: branding.position,
    } : undefined} />;
}
