'use client';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main id="main"><section className="band"><div className="wrap"><div className="empty"><h1>Something went wrong</h1><p>Please try again. If it keeps happening, contact the shop.</p><p className="acts"><button className="btn" onClick={reset}>Try again</button></p></div></div></section></main>;
}
