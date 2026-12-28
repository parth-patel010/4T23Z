import Link from 'next/link';
import { Empty } from '@/components/admin/parts';
export default function NotFound() { return <div className="box"><Empty icon="help" title="Not found">It may have been deleted.</Empty><p style={{ textAlign: 'center' }}><Link className="btn" href="/admin">Go to dashboard</Link></p></div>; }
