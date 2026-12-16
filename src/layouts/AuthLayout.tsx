import type { ReactNode } from 'react';
import { Card } from '../components/layout/Card';
import { env } from '../services/env';
import { cn } from '../utils/cn';

export interface AuthLayoutProps {
  variant?: 'employee' | 'portal';
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  variant = 'employee',
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  const isPortal = variant === 'portal';

  return (
    <div
      className={cn(
        'flex min-h-screen flex-col items-center justify-center px-4 py-8',
        isPortal ? 'bg-portal text-ink' : 'bg-canvas text-ink'
      )}
    >
      <main className="w-full max-w-[440px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-sm font-bold text-ink-inverse shadow-xs">
            {isPortal ? 'CP' : 'EI'}
          </span>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
            {isPortal ? `${env.appName} — Customer Portal` : `${env.appName} — Staff & Platform`}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
        </div>

        <Card className="p-6">{children}</Card>

        {footer && (
          <div className="mt-4 text-center text-xs text-ink-secondary">{footer}</div>
        )}
      </main>
    </div>
  );
}

