import { atlasHandler } from '../server/atlas/handler.mjs';

// Vercel stays closed until trusted production identity and per-role permissions exist.
export default atlasHandler(process.env);
