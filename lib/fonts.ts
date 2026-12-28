import { Anek_Devanagari, Figtree, Outfit } from 'next/font/google';

const outfit = Outfit({ subsets: ['latin'], variable: '--f-outfit' });
const figtree = Figtree({ subsets: ['latin'], variable: '--f-figtree' });
const hindi = Anek_Devanagari({ subsets: ['devanagari'], variable: '--f-hindi' });
export const fonts = `${outfit.variable} ${figtree.variable} ${hindi.variable}`;
