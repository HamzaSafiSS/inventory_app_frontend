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

const ownerSignupSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Full name is required').max(150, 'Full name must not exceed 150 characters'),
    email: z
      .string()
      .trim()
      .min(1, 'Work email is required')
      .email('Enter a valid email address')
      .max(255, 'Email must not exceed 255 characters'),
    phoneNumber: z.string().trim().max(32, 'Phone number must not exceed 32 characters').optional(),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters')
      .max(128, 'Password must not exceed 128 characters')
      .refine((val) => val === val.trim(), 'Password must not start or end with whitespace')
      .refine(
        (val) => /[A-Z]/.test(val) && /[a-z]/.test(val) && /\d/.test(val) && /[^A-Za-z0-9\s]/.test(val),
        'Password must include uppercase, lowercase, digit, and special character'
      ),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function OwnerSignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | undefined>(undefined);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setCorrelationId(undefined);
    setRegisteredEmail(null);

    const parsed = ownerSignupSchema.safeParse({
      fullName,
      email,
      phoneNumber,
      password,
      confirmPassword,
    });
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
      const created = await authService.registerOwner({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phoneNumber: parsed.data.phoneNumber || undefined,
        password: parsed.data.password,
      });
      setRegisteredEmail(created.email);
      setPassword('');
      setConfirmPassword('');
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
      title="Company Owner Sign Up"
      subtitle="Create your Company Owner account, then sign in to set up your company"
      footer={
        <div className="flex flex-col gap-1.5">
          <p>
            Already have an account?{' '}
            <Link to="/auth/login" className="font-medium text-brand hover:underline">
              Sign in
            </Link>
          </p>
          <p className="text-ink-muted">
            Joining an existing company as staff?{' '}
            <Link to="/auth/accept-invitation" className="font-medium text-brand hover:underline">
              Accept Invitation
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {registeredEmail && (
          <Alert
            tone="success"
            title="Company Owner account created"
            description={
              <div className="flex flex-col gap-2">
                <span>
                  Account registered for <strong>{registeredEmail}</strong>. Sign in to create your
                  company workspace.
                </span>
                <Link
                  to="/auth/login"
                  state={{ registeredEmail }}
                  className="inline-flex w-fit items-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-ink-inverse hover:bg-brand-hover"
                >
                  Continue to Sign In
                </Link>
              </div>
            }
          />
        )}

        {formError && (
          <Alert
            tone="error"
            title="Registration failed"
            description={formError}
            correlationId={correlationId}
          />
        )}

        <FormField label="Full Name" required error={fieldErrors.fullName}>
          <TextInput
            autoComplete="name"
            value={fullName}
            disabled={isSubmitting}
            placeholder="Abebe Kebede"
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>

        <FormField label="Work Email" required error={fieldErrors.email}>
          <TextInput
            type="email"
            autoComplete="email"
            value={email}
            disabled={isSubmitting}
            placeholder="owner@company.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>

        <FormField label="Phone Number" optional error={fieldErrors.phoneNumber}>
          <TextInput
            type="tel"
            autoComplete="tel"
            value={phoneNumber}
            disabled={isSubmitting}
            placeholder="+251911000000"
            onChange={(e) => setPhoneNumber(e.target.value)}
          />
        </FormField>

        <FormField
          label="Password"
          required
          error={fieldErrors.password}
          helperText="Minimum 10 characters including uppercase, lowercase, digit, and symbol."
        >
          <PasswordInput
            autoComplete="new-password"
            value={password}
            disabled={isSubmitting}
            placeholder="Create a strong password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <FormField label="Confirm Password" required error={fieldErrors.confirmPassword}>
          <PasswordInput
            autoComplete="new-password"
            value={confirmPassword}
            disabled={isSubmitting}
            placeholder="Re-enter your password"
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </FormField>

        <Button type="submit" fullWidth isLoading={isSubmitting} loadingText="Creating account...">
          Create Owner Account
        </Button>
      </form>
    </AuthLayout>
  );
}

