import { AlertCircle, Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export type StepStatus = 'completed' | 'current' | 'upcoming' | 'failed';

export interface WorkflowStep {
  id: string;
  label: string;
  description?: string;
  status: StepStatus;
}

export interface WorkflowStepperProps {
  steps: WorkflowStep[];
  orientation?: 'responsive' | 'vertical';
  className?: string;
}

export function WorkflowStepper({
  steps,
  orientation = 'responsive',
  className,
}: WorkflowStepperProps) {
  const isHorizontalOnDesktop = orientation === 'responsive';

  return (
    <ol
      className={cn(
        'flex list-none gap-3 p-0 m-0',
        isHorizontalOnDesktop ? 'flex-col md:flex-row md:items-start md:gap-2' : 'flex-col',
        className
      )}
    >
      {steps.map((step, index) => {
        const isCurrent = step.status === 'current';
        const isCompleted = step.status === 'completed';
        const isFailed = step.status === 'failed';
        const isLast = index === steps.length - 1;

        return (
          <li
            key={step.id}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'relative flex gap-3',
              isHorizontalOnDesktop && 'md:flex-1 md:flex-col md:items-center md:text-center'
            )}
          >
            <div className="flex items-center gap-2 md:w-full md:justify-center">
              <span
                className={cn(
                  'z-[1] flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums',
                  isCompleted && 'border-brand bg-brand text-ink-inverse',
                  isCurrent && 'border-brand bg-brand-tint text-brand ring-2 ring-brand/20',
                  isFailed && 'border-status-error-solid bg-status-error-bg text-status-error-text',
                  step.status === 'upcoming' && 'border-line-strong bg-surface text-ink-muted'
                )}
              >
                {isCompleted ? (
                  <Icon icon={Check} size="xs" />
                ) : isFailed ? (
                  <Icon icon={AlertCircle} size="xs" />
                ) : (
                  index + 1
                )}
              </span>
              {!isLast && isHorizontalOnDesktop && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'hidden h-0.5 flex-1 md:block',
                    isCompleted ? 'bg-brand' : 'bg-line-subtle'
                  )}
                />
              )}
            </div>

            <div className="flex flex-col pb-2 md:pb-0">
              <span
                className={cn(
                  'text-xs font-semibold',
                  isCurrent && 'text-brand',
                  isFailed && 'text-status-error-text',
                  isCompleted && 'text-ink',
                  step.status === 'upcoming' && 'text-ink-muted'
                )}
              >
                {step.label}
              </span>
              {step.description && (
                <span className="text-[11px] text-ink-muted">{step.description}</span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

