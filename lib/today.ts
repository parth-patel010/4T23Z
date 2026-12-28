import 'server-only';
import { niceDate } from './shared';
export const today = () => niceDate(new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10));
