import { cloudinaryHandler } from '../server/cloudinary.mjs';

// The POS has no server-side production identity or authorization provider yet.
export default cloudinaryHandler(process.env);
