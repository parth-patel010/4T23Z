import Image from 'next/image';
import { catIcon } from '@/lib/shared';
import type { Category } from '@/lib/types';
import { Icon } from './Icon';

/** The category's own picture, or its icon when no picture was added. */
export const CatPic = ({ c, s = 34 }: { c: Category; s?: number }) => (c.image ? <Image className="cat-img" src={c.image} alt="" width={160} height={160} sizes="96px" /> : <Icon n={catIcon(c)} s={s} />);
