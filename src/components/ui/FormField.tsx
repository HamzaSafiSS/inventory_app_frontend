import {
  cloneElement,
  isValidElement,
  useId,
  type HTMLAttributes,
  type LabelHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface FormLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
}

export function FormLabel({
  required = false,
  optional = false,
  children,
  className,
  ...rest
}: FormLabelProps) {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-1 text-[13px] font-medium leading-[1.35] text-ink-secondary',
        className
      )}
      {...rest}
    >
      <span>{children}</span>
      {required && (
        <span aria-hidden="true" className="text-status-error-text">
          *
        </span>
      )}
      {!required && optional && (
        <span className="text-xs font-normal text-ink-muted">(Optional)</span>
      )}
    </label>
  );
}

export interface HelperTextProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export function HelperText({ children, className, ...rest }: HelperTextProps) {
  return (
    <p className={cn('text-xs leading-[1.4] text-ink-muted', className)} {...rest}>
      {children}
    </p>
  );
}

export interface ValidationMessageProps extends HTMLAttributes<HTMLParagraphElement> {
  children?: ReactNode;
}

export function ValidationMessage({ children, className, ...rest }: ValidationMessageProps) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn(
        'flex items-start gap-1.5 text-xs font-medium leading-[1.4] text-status-error-text',
        className
      )}
      {...rest}
    >
      <Icon icon={AlertCircle} size="xs" className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export interface FormFieldProps {
  label: ReactNode;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  helperText?: ReactNode;
  error?: ReactNode;
  children: ReactElement<Record<string, unknown>>;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  optional = false,
  helperText,
  error,
  children,
  className,
}: FormFieldProps) {
  const generatedId = useId();
  const childProps = isValidElement(children) ? children.props : {};
  const controlId =
    htmlFor ?? (typeof childProps.id === 'string' ? childProps.id : `field-${generatedId}`);
  const helperId = helperText ? `${controlId}-helper` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  const existingDescribedBy =
    typeof childProps['aria-describedby'] === 'string'
      ? childProps['aria-describedby']
      : undefined;
  const describedBy = [existingDescribedBy, helperId, errorId].filter(Boolean).join(' ') || undefined;

  const enhancedControl = isValidElement(children)
    ? cloneElement(children, {
        id: controlId,
        'aria-invalid': error ? true : childProps['aria-invalid'],
        'aria-required': required ? true : childProps['aria-required'],
        'aria-describedby': describedBy,
        ...(typeof children.type !== 'string'
          ? { isInvalid: Boolean(error) || Boolean(childProps.isInvalid) }
          : {}),
      })
    : children;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <FormLabel htmlFor={controlId} required={required} optional={optional}>
        {label}
      </FormLabel>
      {enhancedControl}
      {error && <ValidationMessage id={errorId}>{error}</ValidationMessage>}
      {helperText && <HelperText id={helperId}>{helperText}</HelperText>}
    </div>
  );
}

