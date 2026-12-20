import { forwardRef, type ReactNode } from 'react';
import {
  NumberInputRoot,
  NumberInputInput,
  NumberInputControl,
  type NumberInputRootProps,
  type NumberInputInputProps,
  type NumberInputValueChangeDetails,
} from '@chakra-ui/react/number-input';

type BaseNumberInputProps = Omit<
  NumberInputRootProps,
  'children' | 'onValueChange' | 'value' | 'defaultValue' | 'onChange'
>;

export interface NumberInputProps extends BaseNumberInputProps {
  value?: number | string;
  defaultValue?: number | string;
  onChange?: (valueAsString: string, valueAsNumber: number) => void;
  children?: ReactNode;
}

export const NumberInput = forwardRef<HTMLDivElement, NumberInputProps>(
  ({ onChange, children, value, defaultValue, ...props }, ref) => (
    <NumberInputRoot
      ref={ref}
      value={typeof value === 'number' ? value.toString() : value}
      defaultValue={typeof defaultValue === 'number' ? defaultValue.toString() : defaultValue}
      onValueChange={(details: NumberInputValueChangeDetails) =>
        onChange?.(details.value, details.valueAsNumber)
      }
      {...props}
    >
      {children}
    </NumberInputRoot>
  ),
);
NumberInput.displayName = 'NumberInput';

export type NumberInputFieldProps = NumberInputInputProps;

export const NumberInputField = forwardRef<HTMLInputElement, NumberInputFieldProps>((props, ref) => (
  <NumberInputControl>
    <NumberInputInput ref={ref} {...props} />
  </NumberInputControl>
));
NumberInputField.displayName = 'NumberInputField';
