# Asset inventory

Bundled fonts live in src/assets/fonts/. Inter variable WOFF2 includes the official Inter OFL notice. Noto Sans Tamil Regular and Bold are from the system Debian fonts-noto-core package, with its copyright and license notice. Both are local for UI and receipt rendering.

All photos below were cropped from the screenshots supplied with the Gunam Mobile design brief and encoded as WebP at their cropped native dimensions. The crops avoid the gallery attribution controls and preserve the photographs' aspect ratios.

| Asset | Source | Size | Purpose and restrictions |
|---|---|---|---|
| `src/assets/shop/storefront.webp` | Image 10, Screenshot from 2026-12-07 00-17-57.png | 560 × 357, 53.9 kB | Demo entry hero. Preserve the recognizable green shutters and yellow counter. |
| `src/assets/shop/interior.webp` | Image 9, Screenshot from 2026-12-07 00-18-06.png | 568 × 399, 58.3 kB | Dashboard welcome only. Use a green overlay for text contrast. |
| `src/assets/brand/counter-logo.webp` | Image 10, Screenshot from 2026-12-07 00-17-57.png, yellow counter | 75 × 51, 1.8 kB | Photographic logo crop for entry, navigation and demo receipts. Keep small and proportional. |

The other eight screenshots are design references and are not bundled. The supplied ZTE phone photo does not match a demo catalogue item. Product surfaces use Lucide category icons pending verified model-specific photos. Keep the supplied photos within the project demo. Production reuse or distribution of photography should be confirmed with the rights holders. Vite bundles the assets with the app. No service worker is supplied for offline cold starts.

Browser-uploaded images supplement the bundled assets. Retail staff should use shop-owned or approved photos. Media persists locally and travels with exported JSON backups. Approved images may also be synced to Cloudinary in protected development. See [Media Storage](MEDIA_STORAGE.md).
