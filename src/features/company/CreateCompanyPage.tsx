import { useState, type FormEvent } from 'react';
import { Building2, LogOut } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { Alert } from '../../components/feedback/Alert';
import { ErrorState } from '../../components/feedback/ErrorState';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { TextInput } from '../../components/ui/TextInput';
import { AuthLayout } from '../../layouts/AuthLayout';
import { normalizeApiError } from '../../services/apiClient';
import { companyService } from '../../services/companyService';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';

const createCompanySchema = z.object({
  companyCode: z
    .string()
    .trim()
    .min(1, 'Company code is required')
    .max(50, 'Company code must not exceed 50 characters'),
  companyName: z
    .string()
    .trim()
    .min(1, 'Company name is required')
    .max(200, 'Company name must not exceed 200 characters'),
  legalName: z.string().trim().max(200, 'Legal name must not exceed 200 characters').optional(),
  businessRegistrationNumber: z
    .string()
    .trim()
    .max(100, 'Business registration number must not exceed 100 characters')
    .optional(),
  taxIdentificationNumber: z
    .string()
    .trim()
    .max(100, 'Tax identification number must not exceed 100 characters')
    .optional(),
  email: z
    .string()
    .trim()
    .max(255, 'Email must not exceed 255 characters')
    .refine((val) => !val || z.string().email().safeParse(val).success, 'Enter a valid company email')
    .optional(),
  phoneNumber: z.string().trim().max(32, 'Phone number must not exceed 32 characters').optional(),
  address: z.string().trim().optional(),
  defaultCurrency: z
    .string()
    .trim()
    .max(3, 'Currency code must be 3 letters')
    .refine((val) => !val || val.length === 3, 'Currency code must be 3 letters (e.g. ETB)')
    .optional(),
  defaultLanguage: z.string().trim().max(10, 'Language code must not exceed 10 characters').optional(),
});

export function CreateCompanyPage() {
  const { user, memberships, switchCompany, logout } = useEmployeeAuth();
  const navigate = useNavigate();

  const [companyCode, setCompanyCode] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [businessRegistrationNumber, setBusinessRegistrationNumber] = useState('');
  const [taxIdentificationNumber, setTaxIdentificationNumber] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('ETB');
  const [defaultLanguage, setDefaultLanguage] = useState('en');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [correlationId, setCorrelationId] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user?.companyOwner) {
    return (
      <div className="mx-auto max-w-[680px] py-12 px-4">
        <ErrorState
          kind="forbidden"
          headingAs="h1"
          title="Company Owner Access Required"
          description="Only registered and authenticated Company Owners can create a new company."
          action={
            <div className="flex flex-wrap items-center gap-2">
              {memberships.length > 0 && (
                <Link
                  to="/"
                  className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-hover"
                >
                  Return to Workspace
                </Link>
              )}
              <Button variant="outline" leadingIcon={LogOut} onClick={() => void logout()}>
                Sign Out
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setCorrelationId(undefined);

    const parsed = createCompanySchema.safeParse({
      companyCode,
      companyName,
      legalName,
      businessRegistrationNumber,
      taxIdentificationNumber,
      email,
      phoneNumber,
      address,
      defaultCurrency,
      defaultLanguage,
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
      const created = await companyService.createCompany({
        companyCode: parsed.data.companyCode,
        companyName: parsed.data.companyName,
        legalName: parsed.data.legalName || undefined,
        businessRegistrationNumber: parsed.data.businessRegistrationNumber || undefined,
        taxIdentificationNumber: parsed.data.taxIdentificationNumber || undefined,
        email: parsed.data.email || undefined,
        phoneNumber: parsed.data.phoneNumber || undefined,
        address: parsed.data.address || undefined,
        defaultCurrency: parsed.data.defaultCurrency || 'ETB',
        defaultLanguage: parsed.data.defaultLanguage || 'en',
      });
      await switchCompany(created.id);
      navigate('/', { replace: true });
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
      title="Create Your Company"
      subtitle={`Signed in as ${user.fullName} (${user.email})`}
      footer={
        <div className="flex flex-wrap items-center justify-center gap-3">
          {memberships.length > 0 && (
            <Link to="/select-company" className="font-medium text-brand hover:underline">
              Back to Company Selection
            </Link>
          )}
          <Button variant="ghost" size="sm" leadingIcon={LogOut} onClick={() => void logout()}>
            Sign Out
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {memberships.length === 0 && (
          <Alert
            tone="info"
            title="Set up your first company"
            description="Create a company to activate your Company Owner workspace and begin managing branches, warehouses, products, and staff."
          />
        )}

        {formError && (
          <Alert
            tone="error"
            title="Could not create company"
            description={formError}
            correlationId={correlationId}
          />
        )}

        <FormField
          label="Company Code"
          required
          error={fieldErrors.companyCode}
          helperText="Unique short code (automatically uppercased, e.g. ACME)."
        >
          <TextInput
            value={companyCode}
            disabled={isSubmitting}
            placeholder="ACME"
            onChange={(e) => setCompanyCode(e.target.value)}
          />
        </FormField>

        <FormField label="Company Name" required error={fieldErrors.companyName}>
          <TextInput
            value={companyName}
            disabled={isSubmitting}
            placeholder="Acme Trading PLC"
            onChange={(e) => setCompanyName(e.target.value)}
          />
        </FormField>

        <FormField label="Legal Name" optional error={fieldErrors.legalName}>
          <TextInput
            value={legalName}
            disabled={isSubmitting}
            placeholder="Acme Trading Private Limited Company"
            onChange={(e) => setLegalName(e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Business Registration #"
            optional
            error={fieldErrors.businessRegistrationNumber}
          >
            <TextInput
              value={businessRegistrationNumber}
              disabled={isSubmitting}
              placeholder="REG-10293"
              onChange={(e) => setBusinessRegistrationNumber(e.target.value)}
            />
          </FormField>

          <FormField label="TIN" optional error={fieldErrors.taxIdentificationNumber}>
            <TextInput
              value={taxIdentificationNumber}
              disabled={isSubmitting}
              placeholder="0045129801"
              onChange={(e) => setTaxIdentificationNumber(e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Company Email" optional error={fieldErrors.email}>
            <TextInput
              type="email"
              value={email}
              disabled={isSubmitting}
              placeholder="info@acme.com"
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <FormField label="Phone Number" optional error={fieldErrors.phoneNumber}>
            <TextInput
              type="tel"
              value={phoneNumber}
              disabled={isSubmitting}
              placeholder="+251115550000"
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Address" optional error={fieldErrors.address}>
          <TextInput
            value={address}
            disabled={isSubmitting}
            placeholder="Bole Sub-City, Addis Ababa"
            onChange={(e) => setAddress(e.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Default Currency" optional error={fieldErrors.defaultCurrency}>
            <TextInput
              value={defaultCurrency}
              disabled={isSubmitting}
              maxLength={3}
              placeholder="ETB"
              onChange={(e) => setDefaultCurrency(e.target.value.toUpperCase())}
            />
          </FormField>

          <FormField label="Default Language" optional error={fieldErrors.defaultLanguage}>
            <TextInput
              value={defaultLanguage}
              disabled={isSubmitting}
              placeholder="en"
              onChange={(e) => setDefaultLanguage(e.target.value)}
            />
          </FormField>
        </div>

        <Button
          type="submit"
          fullWidth
          leadingIcon={Building2}
          isLoading={isSubmitting}
          loadingText="Creating company..."
        >
          Create Company
        </Button>
      </form>
    </AuthLayout>
  );
}

