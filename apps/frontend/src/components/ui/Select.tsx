import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export interface SelectProps extends ComponentPropsWithoutRef<'select'> {
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ style, placeholder, children, defaultValue, value, ...props }, ref) => {
    const computedDefault = defaultValue ?? (placeholder ? '' : undefined);

    return (
      <select
        ref={ref}
        defaultValue={computedDefault}
        value={value}
        style={{
          width: '100%',
          padding: '0.5rem 0.75rem',
          borderRadius: '0.5rem',
          border: '1px solid var(--chakra-colors-gray-200)',
          backgroundColor: 'var(--chakra-colors-white)',
          color: 'var(--chakra-colors-gray-800)',
          fontSize: '1rem',
          lineHeight: 1.5,
          appearance: 'none',
          ...style,
        }}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        ) : null}
        {children}
      </select>
    );
  },
);
Select.displayName = 'Select';
