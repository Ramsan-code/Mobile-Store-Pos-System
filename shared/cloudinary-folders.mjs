export const cloudinaryAssetFolders = Object.freeze({
  'shop-logo': 'gunam-mobile/branding/logos',
  background: 'gunam-mobile/branding/backgrounds',
  product: 'gunam-mobile/products',
  'invoice-logo': 'gunam-mobile/invoices',
});

export const cloudinaryDiagnosticFolder = 'gunam-mobile/integration-tests';

const deliveryFolders = new Set([
  ...Object.values(cloudinaryAssetFolders),
  // Previously saved provider references, never used as upload destinations.
  'kunam-mobiles/branding/logos', 'kunam-mobiles/branding/backgrounds',
  'kunam-mobiles/products', 'kunam-mobiles/invoices',
]);

export function cloudinaryDeliveryUrl(publicId, secureUrl) {
  if (typeof publicId !== 'string' || typeof secureUrl !== 'string') return undefined;
  const slash = publicId.lastIndexOf('/');
  if (!deliveryFolders.has(publicId.slice(0, slash)) || !/^[a-f0-9]{64}$/.test(publicId.slice(slash + 1))) return undefined;
  try {
    const url = new URL(secureUrl);
    if (url.origin !== 'https://res.cloudinary.com' || url.username || url.password ||
        !/^\/[\w-]+\/image\/upload\//.test(url.pathname) ||
        !['.jpg', '.jpeg', '.png', '.webp'].some((ext) => url.pathname.endsWith('/' + publicId + ext))) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}
