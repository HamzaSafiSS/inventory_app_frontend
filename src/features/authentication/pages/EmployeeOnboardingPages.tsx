import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import { Alert } from '../../../components/feedback/Alert';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { TextInput } from '../../../components/ui/TextInput';
import { AuthLayout } from '../../../layouts/AuthLayout';
import { normalizeApiError } from '../../../services/apiClient';
import { authService } from '../../../services/authService';

const activateSchema = z.object({
  token: z.string().trim().min(1, 'Activation token is required'),
  fullName: z.string().trim().optional(),
  password: z.string().optional(),
});

const acceptInviteSchema = z.object({
  token: z.string().trim().min(1, 'Invitation token is required'),
  fullName: z.string().trim().optional(),
  password: z.string().optional(),
  currentPassword: z.string().optional(),
});

export function EmployeeActivateAccountPage() {
  const [token, setToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [tokenError, setTokenError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [activatedEmail, setActivatedEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setTokenError(undefined);
    setActivatedEmail(null);

    const parsed = activateSchema.safeParse({ token, fullName, password });
    if (!parsed.success) {
      setTokenError(parsed.error.issues[0]?.message);
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await authService.activateAccount({
        token: parsed.data.token,
        fullName: parsed.data.fullName || undefined,
        password: parsed.data.password || undefined,
      });
      setActivatedEmail(profile.email);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="employee"
      title="Activate Account"
      subtitle="Activate your pending internal employee account"
      footer={
        <Link to="/auth/login" className="font-medium text-brand hover:underline">
          Back to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {activatedEmail && (
          <Alert
            tone="success"
            title="Account activated"
            description={
              <span>
                {activatedEmail} is now active.{' '}
                <Link to="/auth/login" className="font-medium underline">
                  Sign in now
                </Link>
              </span>
            }
          />
        )}
        {error && <Alert tone="error" title="Activation failed" description={error} />}

        <FormField label="Activation Token" required error={tokenError}>
          <TextInput
            variant="code"
            value={token}
            disabled={isSubmitting}
            placeholder="Paste activation token"
            onChange={(e) => setToken(e.target.value)}
          />
        </FormField>

        <FormField label="Full Name" optional>
          <TextInput
            value={fullName}
            disabled={isSubmitting}
            placeholder="Your full name"
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>

        <FormField
          label="Password"
          optional
          helperText="Required if your account does not already have a password."
        >
          <PasswordInput
            autoComplete="new-password"
            value={password}
            disabled={isSubmitting}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Activating...">
          Activate Account
        </Button>
      </form>
    </AuthLayout>
  );
}

export function EmployeeAcceptInvitationPage() {
  const [token, setToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [tokenError, setTokenError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [acceptedEmail, setAcceptedEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setTokenError(undefined);
    setAcceptedEmail(null);

    const parsed = acceptInviteSchema.safeParse({ token, fullName, password, currentPassword });
    if (!parsed.success) {
      setTokenError(parsed.error.issues[0]?.message);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authService.acceptInvitation({
        token: parsed.data.token,
        fullName: parsed.data.fullName || undefined,
        password: parsed.data.password || undefined,
        currentPassword: parsed.data.currentPassword || undefined,
      });
      setAcceptedEmail(result.email);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="employee"
      title="Accept Company Invitation"
      subtitle="Join a company workspace using your administrator invitation token"
      footer={
        <Link to="/auth/login" className="font-medium text-brand hover:underline">
          Back to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {acceptedEmail && (
          <Alert
            tone="success"
            title="Invitation accepted"
            description={
              <span>
                Membership provisioned for {acceptedEmail}.{' '}
                <Link to="/auth/login" className="font-medium underline">
                  Sign in to workspace
                </Link>
              </span>
            }
          />
        )}
        {error && <Alert tone="error" title="Could not accept invitation" description={error} />}

        <FormField label="Invitation Token" required error={tokenError}>
          <TextInput
            variant="code"
            value={token}
            disabled={isSubmitting}
            placeholder="Paste invitation token"
            onChange={(e) => setToken(e.target.value)}
          />
        </FormField>

        <FormField label="Full Name" optional>
          <TextInput
            value={fullName}
            disabled={isSubmitting}
            placeholder="Required for new users"
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>

        <FormField
          label="New Password"
          optional
          helperText="Provide if creating a new account (min 10 chars with upper, lower, digit, symbol)."
        >
          <PasswordInput
            autoComplete="new-password"
            value={password}
            disabled={isSubmitting}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <FormField
          label="Current Password"
          optional
          helperText="Provide if you already have an active internal account."
        >
          <PasswordInput
            autoComplete="current-password"
            value={currentPassword}
            disabled={isSubmitting}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
        </FormField>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Accepting...">
          Accept Invitation
        </Button>
      </form>
    </AuthLayout>
  );
}

export function EmployeeRegisterNoticePage() {
  return (
    <AuthLayout
      variant="employee"
      title="Invitation Required"
      subtitle="Employee self-registration is disabled"
    >
      <div className="flex flex-col gap-4">
        <Alert
          tone="info"
          title="Invite-only internal access"
          description="Internal employee accounts are provisioned by a Company Administrator or Company Owner. Ask your administrator for an invitation token, or sign up as a Company Owner to create a new company."
        />
        <div className="flex flex-col gap-2">
          <Link
            to="/auth/signup"
            className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center rounded-md bg-brand px-4 text-sm font-medium text-ink-inverse hover:bg-brand-hover"
          >
            Sign Up as Company Owner
          </Link>
          <Link
            to="/auth/accept-invitation"
            className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-hover"
          >
            Accept Invitation
          </Link>
          <Link
            to="/auth/login"
            className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-hover"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

