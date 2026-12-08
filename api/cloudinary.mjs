import { cloudinaryHandler } from '../server/cloudinary.mjs';

export const config = { api: { bodyParser: false } };
export default cloudinaryHandler(process.env);
