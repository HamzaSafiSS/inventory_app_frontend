import { useMemo, useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { Alert, useToast } from '../../components/feedback';
import { Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { TextInput } from '../../components/ui/TextInput';
import { SYSTEM_ROLES } from '../../config/permissions';
import { normalizeApiError } from '../../services/apiClient';
import { userManagementService } from '../../services/userManagementService';
import type { CompanyUserView } from '../../types/auth';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';

export interface CreateCompanyAdministratorModalProps {
  open: boolean;
  onClose: () => void;
  defaultCompanyId?: string | null;
  onCreated?: (created: CompanyUserView, companyId: string) => void;
}

const createAdminSchema = z
  .object({
    companyId: z.string().min(1, 'Select an existing company'),
    fullName: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .max(150, 'Full name must not exceed 150 characters'),
    email: z
      .string()
      .trim()
      .min(1, 'Email is required')
      .max(255, 'Email must not exceed 255 characters')
      .email('Enter a valid email address'),
    phoneNumber: z
      .string()
      .trim()
      .max(32, 'Phone number must not exceed 32 characters')
      .optional(),
    sendActivationToken: z.boolean(),
    initialPassword: z.string().optional(),
    confirmPassword: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.sendActivationToken) {
      if (!data.initialPassword || data.initialPassword.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['initialPassword'],
          message: 'Initial password must be at least 4 characters',
        });
      } else if (data.initialPassword.length > 128) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['initialPassword'],
          message: 'Initial password must not exceed 128 characters',
        });
      }
      if (data.initialPassword !== data.confirmPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['confirmPassword'],
          message: 'Passwords do not match',
        });
      }
    }
  });

export function CreateCompanyAdministratorModal({
  open,
  onClose,
  defaultCompanyId,
  onCreated,
}: CreateCompanyAdministratorModalProps) {
  if (!open) {
    return null;
  }

  return (
    <CreateCompanyAdministratorModalContent
      key={defaultCompanyId ?? 'default'}
      onClose={onClose}
      defaultCompanyId={defaultCompanyId}
      onCreated={onCreated}
    />
  );
}

function CreateCompanyAdministratorModalContent({
  onClose,
  defaultCompanyId,
  onCreated,
}: Omit<CreateCompanyAdministratorModalProps, 'open'>) {
  const { memberships, activeCompany } = useEmployeeAuth();
  const { pushToast } = useToast();

  const ownedCompanies = useMemo(
    () =>
      memberships.filter(
        (m) =>
          m.companyStatus === 'ACTIVE' &&
          m.membershipStatus === 'ACTIVE' &&
          m.roles.includes(SYSTEM_ROLES.COMPANY_OWNER)
      ),
    [memberships]
  );

  const resolvedDefaultCompanyId = useMemo(() => {
    const preferred = defaultCompanyId ?? activeCompany?.companyId ?? null;
    if (preferred && ownedCompanies.some((c) => c.companyId === preferred)) {
      return preferred;
    }
    return ownedCompanies[0]?.companyId ?? '';
  }, [activeCompany?.companyId, defaultCompanyId, ownedCompanies]);

  const [companyId, setCompanyId] = useState(resolvedDefaultCompanyId);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sendActivationToken, setSendActivationToken] = useState(false);
  const [initialPassword, setInitialPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setCorrelationId(undefined);

    const parsed = createAdminSchema.safeParse({
      companyId,
      fullName,
      email,
      phoneNumber,
      sendActivationToken,
      initialPassword,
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
      const created = await userManagementService.createCompanyAdministrator(parsed.data.companyId, {
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phoneNumber: parsed.data.phoneNumber || undefined,
        initialPassword: parsed.data.sendActivationToken ? undefined : parsed.data.initialPassword,
        sendActivationToken: parsed.data.sendActivationToken,
      });

      const targetCompany = ownedCompanies.find((c) => c.companyId === parsed.data.companyId);
      pushToast({
        tone: 'success',
        title: 'Company Administrator created',
        message: `${created.fullName ?? parsed.data.fullName} assigned to ${targetCompany?.companyName ?? 'company'}.`,
      });
      onCreated?.(created, parsed.data.companyId);
      onClose();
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
    <Modal
      open
      onClose={onClose}
      isLoading={isSubmitting}
      title="Create Company Administrator"
      description="Create a Company Administrator account (or assign an existing non-member user) to one of your existing companies."
      footer={
        <>
          <Button variant="outline" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-company-admin-form"
            leadingIcon={ShieldCheck}
            isLoading={isSubmitting}
            loadingText="Assigning..."
            disabled={ownedCompanies.length === 0}
          >
            Create &amp; Assign Administrator
          </Button>
        </>
      }
    >
      <form id="create-company-admin-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        {ownedCompanies.length === 0 && (
          <Alert
            tone="warning"
            title="No active owned companies"
            description="You must hold an active Company Owner membership in an active company to assign a Company Administrator."
          />
        )}

        {formError && (
          <Alert
            tone="error"
            title="Could not assign Company Administrator"
            description={formError}
            correlationId={correlationId}
          />
        )}

        <FormField
          label="Target Company"
          required
          error={fieldErrors.companyId}
          helperText="The user will receive the COMPANY_ADMINISTRATOR role with full company-wide operational access."
        >
          <Select
            value={companyId}
            disabled={isSubmitting || ownedCompanies.length === 0}
            isInvalid={Boolean(fieldErrors.companyId)}
            placeholder="Select an existing company..."
            options={ownedCompanies.map((c) => ({
              value: c.companyId,
              label: `${c.companyName} (${c.companyCode})`,
            }))}
            onChange={(e) => setCompanyId(e.target.value)}
          />
        </FormField>

        <FormField label="Full Name" required error={fieldErrors.fullName}>
          <TextInput
            value={fullName}
            disabled={isSubmitting}
            isInvalid={Boolean(fieldErrors.fullName)}
            placeholder="Hana Tesfaye"
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FormField label="Work Email" required error={fieldErrors.email}>
            <TextInput
              type="email"
              value={email}
              disabled={isSubmitting}
              isInvalid={Boolean(fieldErrors.email)}
              placeholder="admin@company.et"
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField label="Phone Number" optional error={fieldErrors.phoneNumber}>
            <TextInput
              type="tel"
              value={phoneNumber}
              disabled={isSubmitting}
              isInvalid={Boolean(fieldErrors.phoneNumber)}
              placeholder="+251911000000"
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </FormField>
        </div>

        <div className="rounded-md border border-line-subtle bg-subtle/50 p-3">
          <Switch
            checked={sendActivationToken}
            disabled={isSubmitting}
            onCheckedChange={setSendActivationToken}
            label="Send activation token by email instead of setting an initial password"
            description="When enabled, a new user will set their password via the activation link."
          />
        </div>

        {!sendActivationToken && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              label="Initial Password"
              required
              error={fieldErrors.initialPassword}
              helperText="Minimum 4 characters."
            >
              <PasswordInput
                value={initialPassword}
                disabled={isSubmitting}
                isInvalid={Boolean(fieldErrors.initialPassword)}
                placeholder="Enter initial password"
                onChange={(e) => setInitialPassword(e.target.value)}
              />
            </FormField>

            <FormField label="Confirm Password" required error={fieldErrors.confirmPassword}>
              <PasswordInput
                value={confirmPassword}
                disabled={isSubmitting}
                isInvalid={Boolean(fieldErrors.confirmPassword)}
                placeholder="Re-enter password"
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </FormField>
          </div>
        )}
      </form>
    </Modal>
  );
}
