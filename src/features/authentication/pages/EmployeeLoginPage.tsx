import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { Alert } from '../../../components/feedback/Alert';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { TextInput } from '../../../components/ui/TextInput';
import { AuthLayout } from '../../../layouts/AuthLayout';
import { normalizeApiError } from '../../../services/apiClient';
import { useEmployeeAuth } from '../EmployeeAuthContext';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function EmployeeLoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useEmployeeAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as {
    from?: string;
    expired?: boolean;
    registeredEmail?: string;
  } | null;

  const [email, setEmail] = useState(locationState?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setCorrelationId(undefined);
    clearSessionMessage();

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const result = await login({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (result.user.actorType === 'SUPER_ADMIN') {
        const target =
          locationState?.from && locationState.from.startsWith('/platform')
            ? locationState.from
            : '/platform';
        navigate(target, { replace: true });
        return;
      }

      if (result.requiresCompanySelection) {
        navigate('/select-company', { replace: true });
        return;
      }

      if (
        result.user.actorType === 'INTERNAL_USER' &&
        result.user.companyOwner &&
        !result.activeCompany &&
        (result.memberships?.length ?? 0) === 0
      ) {
        navigate('/companies/new', { replace: true });
        return;
      }

      const target =
        locationState?.from &&
        !locationState.from.startsWith('/auth') &&
        !locationState.from.startsWith('/portal') &&
        !locationState.from.startsWith('/platform')
          ? locationState.from
          : '/';
      navigate(target, { replace: true });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFormError(normalized.message);
      setCorrelationId(normalized.correlationId);
      if (normalized.fieldErrors.length > 0) {
        const nextFieldErrors: Record<string, string> = {};
        for (const item of normalized.fieldErrors) {
          nextFieldErrors[item.field] = item.message;
        }
        setFieldErrors(nextFieldErrors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="employee"
      title="Sign in to Workspace"
      subtitle="Internal employees and platform administrators"
      footer={
        <div className="flex flex-col gap-1.5">
          <p>
            Starting a new business?{' '}
            <Link to="/auth/signup" className="font-medium text-brand hover:underline">
              Sign up as Company Owner
            </Link>
          </p>
          <p>
            Need to activate an account or accept an invitation?{' '}
            <Link to="/auth/accept-invitation" className="font-medium text-brand hover:underline">
              Accept Invitation
            </Link>{' '}
            or{' '}
            <Link to="/auth/activate" className="font-medium text-brand hover:underline">
              Activate Account
            </Link>
          </p>
          <p className="text-ink-muted">
            Employee accounts require an administrator invitation.
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {(sessionMessage || locationState?.expired) && (
          <Alert
            tone="warning"
            title="Session expired"
            description={sessionMessage ?? 'Your session has expired. Please sign in again.'}
          />
        )}

        {formError && (
          <Alert tone="error" title="Sign in failed" description={formError} correlationId={correlationId} />
        )}

        <FormField label="Work Email" required error={fieldErrors.email}>
          <TextInput
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            placeholder="name@company.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField label="Password" required error={fieldErrors.password}>
          <PasswordInput
            autoComplete="current-password"
            value={password}
            disabled={isSubmitting}
            placeholder="Enter your password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link to="/auth/forgot-password" className="text-xs font-medium text-brand hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Signing in...">
          Sign In
        </Button>
      </form>
    </AuthLayout>
  );
}

