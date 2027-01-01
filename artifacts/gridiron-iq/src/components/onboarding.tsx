import { useEffect, useRef, useState } from 'react';
import { PlayerSelector, TeamSelector } from '@/components/selectors';
import { savePreferences } from '@/hooks/use-preferences';
import { cleanName, NEW_PREFERENCES } from '@/lib/onboarding';

const STEPS = ['What should we call you?', 'What is your favorite NFL team?', 'Who is your favorite active NFL player?'];

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(NEW_PREFERENCES);
  const heading = useRef<HTMLHeadingElement>(null);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    if (step) heading.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);

  const finish = (next: typeof draft) => savePreferences({ ...next, name: cleanName(next.name), done: true });

  return (
    <form
      className="pt-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (last) finish(draft);
        else setStep(step + 1);
      }}
    >
      <p className="text-sm text-muted-foreground">Step {step + 1} of {STEPS.length}. Everything is optional and stays in this browser.</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 font-display text-5xl font-extrabold leading-[0.88] outline-none md:text-6xl" data-testid="text-onboarding-step">{STEPS[step]}</h1>
      <div className="my-4 flex flex-wrap items-center gap-2">
        {step ? <button type="button" className="btn" onClick={() => setStep(step - 1)} data-testid="button-back">Back</button> : null}
        <button type="submit" className="btn btn-primary" data-testid="button-next">{last ? 'Finish' : 'Next'}</button>
        <button type="button" className="textlink ml-auto min-h-11 text-sm" onClick={() => finish(NEW_PREFERENCES)} data-testid="button-skip">Skip setup</button>
      </div>
      {step === 0 ? (
        <label className="block max-w-sm">
          <span className="mb-1 block text-sm font-semibold">First name (optional)</span>
          <input className="field px-3" autoComplete="given-name" maxLength={30} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} data-testid="input-name" />
        </label>
      ) : step === 1 ? (
        <TeamSelector value={draft.team} onChange={(team) => setDraft({ ...draft, team })} />
      ) : (
        <PlayerSelector value={draft.player} team={draft.team} onChange={(player) => setDraft({ ...draft, player })} />
      )}
    </form>
  );
}
