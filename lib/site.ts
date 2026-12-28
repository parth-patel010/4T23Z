/** The live address. Vercel gives the project's own domain, so SITE_URL is only needed elsewhere. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = process.env.SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:3000');
