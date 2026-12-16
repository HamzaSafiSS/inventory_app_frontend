import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export type InlineNoticeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

export interface InlineNoticeProps {
  tone?: InlineNoticeTone;
  children: ReactNode;
  className?: string;
}

const NOTICE_STYLE: Record<InlineNoticeTone, { text: string; icon: typeof Info }> = {
  neutral: { text: 'text-ink-muted', icon: Info },
  success: { text: 'text-status-success-text', icon: CheckCircle2 },
  warning: { text: 'text-status-warning-text', icon: AlertTriangle },
  error: { text: 'text-status-error-text', icon: AlertCircle },
  info: { text: 'text-status-info-text', icon: Info },
};

export function InlineNotice({ tone = 'neutral', children, className }: InlineNoticeProps) {
  const style = NOTICE_STYLE[tone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', style.text, className)}>
      <Icon icon={style.icon} size="xs" />
      <span>{children}</span>
    </span>
  );
}

