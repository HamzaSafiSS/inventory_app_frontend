import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { IconButton } from './IconButton';
import { TextInput, type TextInputProps } from './TextInput';

export type PasswordInputProps = Omit<TextInputProps, 'type' | 'trailingAddon'>;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ disabled, ...rest }, ref) {
    const [visible, setVisible] = useState(false);

    return (
      <TextInput
        ref={ref}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        trailingAddon={
          <IconButton
            icon={visible ? EyeOff : Eye}
            size="sm"
            variant="ghost"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            disabled={disabled}
            onClick={() => setVisible((prev) => !prev)}
          />
        }
        {...rest}
      />
    );
  }
);

