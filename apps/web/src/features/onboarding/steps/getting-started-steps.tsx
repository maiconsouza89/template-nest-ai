import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';
import {
  GETTING_STARTED_STEPS,
  type GettingStartedStep,
} from '@/lib/navigation';
import { STEP_TITLES } from './step-fields';

type StepState = 'done' | 'current' | 'todo';

const MARKER_CLASS: Record<StepState, string> = {
  done: 'bg-primary text-primary-foreground',
  current: 'border-2 border-primary text-primary',
  todo: 'border border-border text-muted-foreground',
};

/**
 * The trail of the getting started, the wizard of the frame: the four steps
 * side by side, linked by a line, "Email confirmado" always done, the ones
 * before `current` done, by their place, and `current` marked with
 * `aria-current="step"`. Every name is in the DOM; under 568px only the one
 * of `current` shows, the others only for screen readers. On a computer,
 * 520px centered over the column of the form.
 */
export function GettingStartedSteps({
  current,
}: {
  current: GettingStartedStep;
}) {
  const currentIndex = GETTING_STARTED_STEPS.indexOf(current) + 1;
  const names = [
    'Email confirmado',
    ...GETTING_STARTED_STEPS.map((step) => STEP_TITLES[step]),
  ];

  return (
    <ol
      aria-label="Etapas dos primeiros passos"
      className="grid grid-cols-4 min-[568px]:-mx-17.5 min-[568px]:w-130"
    >
      {names.map((name, index) => {
        const state: StepState =
          index < currentIndex
            ? 'done'
            : index === currentIndex
              ? 'current'
              : 'todo';
        return (
          <li
            key={name}
            aria-current={state === 'current' ? 'step' : undefined}
            className="relative flex flex-col items-center gap-2"
          >
            {index > 0 && (
              // The line from the step before, with a gap around each marker.
              <span
                aria-hidden
                className="absolute top-3 right-[calc(50%+20px)] left-[calc(-50%+20px)] h-px bg-border"
              />
            )}
            <span
              aria-hidden
              className={cn(
                'flex size-6 items-center justify-center rounded-full text-xs',
                MARKER_CLASS[state],
              )}
            >
              {state === 'done' ? (
                <CheckIcon className="size-3.5" strokeWidth={3} />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                'text-center text-[13px] leading-5',
                state === 'todo' ? 'text-muted-foreground' : 'text-foreground',
                state === 'current' ? 'font-medium' : 'max-[567px]:sr-only',
              )}
            >
              {name}
              {state === 'done' && <span className="sr-only">, feita</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
