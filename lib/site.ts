/** The live address. Vercel gives the project's own domain, so SITE_URL is only needed elsewhere. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const set = (process.env.SITE_URL ?? '').trim().replace(/\/+$/, '');
/** A localhost address copied to Vercel would break payments, because Cashfree only accepts the live https address. */
const wrong = !!vercel && /^https?:\/\/(localhost|127\.0\.0\.1)(:|$)/i.test(set);
export const SITE_URL = (!wrong && set) || (vercel ? `https://${vercel}` : 'http://localhost:3000');
