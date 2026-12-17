import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface IdentifierChipProps {
  value: string;
  label?: string;
  copyable?: boolean;
  className?: string;
}

export function IdentifierChip({
  value,
  label,
  copyable = false,
  className,
}: IdentifierChipProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-xs border border-line-subtle bg-subtle px-2 py-0.5 font-mono text-xs font-medium text-ink',
        className
      )}
    >
      {label && <span className="shrink-0 font-sans text-[11px] text-ink-muted">{label}:</span>}
      <span className="break-all">{value}</span>
      {copyable && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label ?? 'reference'} ${value}`}
          className="inline-flex items-center rounded-xs p-0.5 text-ink-muted hover:bg-surface hover:text-ink"
        >
          <Icon icon={copied ? Check : Copy} size="xs" className="h-3 w-3" />
          <span className="sr-only">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      )}
    </span>
  );
}

