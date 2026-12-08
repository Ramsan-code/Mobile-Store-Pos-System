import { atlasHandler } from '../server/atlas/handler.mjs';

export const config = { api: { bodyParser: false } };
export default atlasHandler(process.env);
