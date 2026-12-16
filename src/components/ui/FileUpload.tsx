import { Link2, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { IconButton } from './IconButton';
import { TextInput } from './TextInput';

export interface FileUploadProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperNotice?: string;
  previewAlt?: string;
  showPreview?: boolean;
  disabled?: boolean;
  isInvalid?: boolean;
  className?: string;
}

/**
 * Reference-based file attachment input aligned with GAP-10 Option A:
 * v1 captures URL/reference strings (`imageUrl`, `signatureReference`, `photoReference`)
 * without performing binary multipart uploads.
 */
export function FileUpload({
  id,
  value,
  onChange,
  placeholder = 'https://... or reference identifier',
  helperNotice = 'URL or reference string mode (binary uploads deferred in v1).',
  previewAlt = 'Attachment preview',
  showPreview = false,
  disabled = false,
  isInvalid = false,
  className,
}: FileUploadProps) {
  const looksLikeUrl = /^https?:\/\//i.test(value.trim());

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-lg border border-dashed border-line-control bg-subtle/50 p-3',
        isInvalid && 'border-status-error-solid bg-status-error-bg/30',
        className
      )}
    >
      <TextInput
        id={id}
        type="text"
        value={value}
        disabled={disabled}
        isInvalid={isInvalid}
        placeholder={placeholder}
        leadingAddon={<Icon icon={Link2} size="sm" />}
        trailingAddon={
          value && !disabled ? (
            <IconButton
              icon={X}
              size="sm"
              variant="ghost"
              aria-label="Clear reference"
              onClick={() => onChange('')}
            />
          ) : undefined
        }
        onChange={(event) => onChange(event.target.value)}
      />

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-ink-muted">{helperNotice}</span>
        {showPreview && looksLikeUrl && (
          <img
            src={value.trim()}
            alt={previewAlt}
            className="h-10 w-10 rounded-sm border border-line-subtle object-cover"
          />
        )}
      </div>
    </div>
  );
}

