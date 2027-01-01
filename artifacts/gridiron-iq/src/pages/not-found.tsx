import { Link } from 'wouter';
import { usePageTitle } from '@/hooks/use-page';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="flex min-h-[65dvh] flex-col items-start justify-center gap-5">
      <h1 className="font-display text-7xl font-extrabold leading-[0.82] md:text-9xl">Out of bounds</h1>
      <p className="max-w-prose text-muted-foreground">There is no page at this address.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary" data-testid="link-overview">Season overview</Link>
        <Link href="/players" className="btn" data-testid="link-players">Explore players</Link>
      </div>
    </div>
  );
}
