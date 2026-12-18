import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { Alert } from '../../../../components/feedback/Alert';
import { Button } from '../../../../components/ui/Button';
import { FormField } from '../../../../components/ui/FormField';
import { PasswordInput } from '../../../../components/ui/PasswordInput';
import { TextInput } from '../../../../components/ui/TextInput';
import { AuthLayout } from '../../../../layouts/AuthLayout';
import { normalizeApiError } from '../../../../services/apiClient';
import { portalAuthService } from '../../../../services/portalAuthService';
import { usePortalAuth } from '../../PortalAuthContext';

const portalLoginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const portalRegisterSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(150),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address').max(255),
  phoneNumber: z.string().trim().max(32).optional(),
  password: z.string().min(4, 'Password must be at least 4 characters').max(128, 'Password must not exceed 128 characters'),
});

const portalForgotSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

const portalResetSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required'),
  newPassword: z.string().min(4, 'Password must be at least 4 characters').max(128, 'Password must not exceed 128 characters'),
});

export function PortalLoginPage() {
  const { login, sessionMessage, clearSessionMessage } = usePortalAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { from?: string; expired?: boolean } | null;

  const [email, setEmail] = useState('');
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

    const parsed = portalLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await login(parsed.data);
      const target =
        locationState?.from &&
        locationState.from.startsWith('/portal') &&
        !locationState.from.startsWith('/portal/auth')
          ? locationState.from
          : '/portal';
      navigate(target, { replace: true });
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFormError(normalized.message);
      setCorrelationId(normalized.correlationId);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="portal"
      title="Customer Portal Sign In"
      subtitle="Track orders and deliveries from your linked seller companies"
      footer={
        <p>
          New customer?{' '}
          <Link to="/portal/auth/register" className="font-medium text-brand hover:underline">
            Create Portal Account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {(sessionMessage || locationState?.expired) && (
          <Alert
            tone="warning"
            title="Portal session expired"
            description={sessionMessage ?? 'Your customer portal session has expired. Please sign in again.'}
          />
        )}
        {formError && (
          <Alert tone="error" title="Sign in failed" description={formError} correlationId={correlationId} />
        )}

        <FormField label="Email" required error={fieldErrors.email}>
          <TextInput
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            placeholder="customer@example.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField label="Password" required error={fieldErrors.password}>
          <PasswordInput
            autoComplete="current-password"
            value={password}
            disabled={isSubmitting}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link to="/portal/auth/forgot-password" className="text-xs font-medium text-brand hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Signing in...">
          Sign In to Portal
        </Button>
      </form>
    </AuthLayout>
  );
}

export function PortalRegisterPage() {
  const { register } = usePortalAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setRegisteredEmail(null);

    const parsed = portalRegisterSchema.safeParse({ fullName, email, phoneNumber, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const account = await register({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phoneNumber: parsed.data.phoneNumber || undefined,
        password: parsed.data.password,
      });
      setRegisteredEmail(account.email);
    } catch (error) {
      const normalized = normalizeApiError(error);
      setFormError(normalized.message);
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
      variant="portal"
      title="Create Customer Portal Account"
      subtitle="Register an isolated customer portal identity"
      footer={
        <p>
          Already registered?{' '}
          <Link to="/portal/auth/login" className="font-medium text-brand hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {registeredEmail && (
          <Alert
            tone="success"
            title="Account registered"
            description={
              <span>
                Customer portal account created for {registeredEmail}.{' '}
                <Link to="/portal/auth/login" className="font-medium underline">
                  Sign in now
                </Link>
              </span>
            }
          />
        )}
        {formError && <Alert tone="error" title="Registration failed" description={formError} />}

        <FormField label="Full Name" required error={fieldErrors.fullName}>
          <TextInput
            value={fullName}
            disabled={isSubmitting}
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>

        <FormField label="Email" required error={fieldErrors.email}>
          <TextInput
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField label="Phone Number" optional error={fieldErrors.phoneNumber}>
          <TextInput
            type="tel"
            value={phoneNumber}
            disabled={isSubmitting}
            onChange={(e) => setPhoneNumber(e.target.value)}
          />
        </FormField>

        <FormField
          label="Password"
          required
          helperText="Minimum 4 characters."
          error={fieldErrors.password}
        >
          <PasswordInput
            autoComplete="new-password"
            value={password}
            disabled={isSubmitting}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Creating account...">
          Create Account
        </Button>
      </form>
    </AuthLayout>
  );
}

export function PortalForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setEmailError(undefined);
    setSuccessMessage(null);

    const parsed = portalForgotSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message);
      return;
    }

    setIsSubmitting(true);
    try {
      const message = await portalAuthService.forgotPassword(parsed.data);
      setSuccessMessage(message);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="portal"
      title="Customer Password Recovery"
      subtitle="Request a password reset token for your portal account"
      footer={
        <Link to="/portal/auth/login" className="font-medium text-brand hover:underline">
          Back to Portal Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {successMessage && (
          <Alert
            tone="success"
            title="Recovery instructions sent"
            description={
              <div className="flex flex-col gap-2">
                <span>{successMessage}</span>
                <Link to="/portal/auth/reset-password" className="font-medium underline">
                  Proceed to Reset Password
                </Link>
              </div>
            }
          />
        )}
        {error && <Alert tone="error" title="Request failed" description={error} />}

        <FormField label="Email" required error={emailError}>
          <TextInput
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Sending...">
          Send Recovery Instructions
        </Button>
      </form>
    </AuthLayout>
  );
}

export function PortalResetPasswordPage() {
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const parsed = portalResetSchema.safeParse({ token, newPassword });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const message = await portalAuthService.resetPassword(parsed.data);
      setSuccessMessage(message);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="portal"
      title="Reset Portal Password"
      subtitle="Enter your recovery token and new password"
      footer={
        <Link to="/portal/auth/login" className="font-medium text-brand hover:underline">
          Back to Portal Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {successMessage && (
          <Alert
            tone="success"
            title="Password reset"
            description={
              <span>
                {successMessage}.{' '}
                <Link to="/portal/auth/login" className="font-medium underline">
                  Sign in now
                </Link>
              </span>
            }
          />
        )}
        {error && <Alert tone="error" title="Reset failed" description={error} />}

        <FormField label="Recovery Token" required error={fieldErrors.token}>
          <TextInput
            variant="code"
            value={token}
            disabled={isSubmitting}
            onChange={(e) => setToken(e.target.value)}
          />
        </FormField>

        <FormField
          label="New Password"
          required
          helperText="Minimum 4 characters."
          error={fieldErrors.newPassword}
        >
          <PasswordInput
            autoComplete="new-password"
            value={newPassword}
            disabled={isSubmitting}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </FormField>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Resetting...">
          Reset Password
        </Button>
      </form>
    </AuthLayout>
  );
}

