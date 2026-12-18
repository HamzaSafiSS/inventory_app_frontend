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

const forgotSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

const resetSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required'),
  newPassword: z.string().min(4, 'Password must be at least 4 characters').max(128, 'Password must not exceed 128 characters'),
});

export function EmployeeForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setEmailError(undefined);
    setSuccessMessage(null);

    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message);
      return;
    }

    setIsSubmitting(true);
    try {
      const message = await authService.forgotPassword({ email: parsed.data.email });
      setSuccessMessage(message);
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="employee"
      title="Forgot Password"
      subtitle="Request a password recovery token for your internal account"
      footer={
        <Link to="/auth/login" className="font-medium text-brand hover:underline">
          Back to Sign In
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
                <Link to="/auth/reset-password" className="font-medium underline">
                  Proceed to Reset Password
                </Link>
              </div>
            }
          />
        )}
        {error && <Alert tone="error" title="Request failed" description={error} />}

        <FormField label="Work Email" required error={emailError}>
          <TextInput
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            placeholder="name@company.com"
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

export function EmployeeResetPasswordPage() {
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

    const parsed = resetSchema.safeParse({ token, newPassword });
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
      const message = await authService.resetPassword(parsed.data);
      setSuccessMessage(message);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setError(normalized.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="employee"
      title="Reset Password"
      subtitle="Enter your recovery token and a strong new password"
      footer={
        <Link to="/auth/login" className="font-medium text-brand hover:underline">
          Back to Sign In
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {successMessage && (
          <Alert
            tone="success"
            title="Password updated"
            description={
              <span>
                {successMessage}.{' '}
                <Link to="/auth/login" className="font-medium underline">
                  Sign in with your new password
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
            placeholder="Paste reset token"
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

