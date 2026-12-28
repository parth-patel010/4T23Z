'use client';
export default function Failed({ reset }: { error: Error; reset: () => void }) {
  return <div className="box"><div className="empty"><b>This page did not load</b><p>Check that the database is running, then try again.</p><button className="btn" type="button" onClick={reset}>Try again</button></div></div>;
}
