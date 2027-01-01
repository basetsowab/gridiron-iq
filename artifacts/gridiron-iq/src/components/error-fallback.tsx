import type { ErrorFallbackProps } from '@/components/error-boundary';

export function PageFallback({ resetError }: ErrorFallbackProps) {
  return (
    <div role="alert" className="flex min-h-[60dvh] flex-col items-start justify-center gap-4">
      <h1 className="font-display text-6xl font-extrabold leading-[0.85]">Flag on the play</h1>
      <p className="max-w-prose text-muted-foreground">This page hit an error. The rest of GridironIQ still works.</p>
      <button type="button" className="btn btn-primary" onClick={resetError} data-testid="button-reset">Try again</button>
    </div>
  );
}
