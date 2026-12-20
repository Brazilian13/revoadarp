import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import {
  CheckboxRoot,
  CheckboxControl,
  CheckboxIndicator,
  CheckboxLabel,
  CheckboxGroup as ChakraCheckboxGroup,
  type CheckboxRootProps,
} from '@chakra-ui/react/checkbox';

type ChakraCheckboxGroupProps = ComponentPropsWithoutRef<typeof ChakraCheckboxGroup>;

export type CheckboxProps = CheckboxRootProps & { children?: ReactNode };

export const Checkbox = forwardRef<HTMLLabelElement, CheckboxProps>(({ children, ...props }, ref) => (
  <CheckboxRoot ref={ref} {...props}>
    <CheckboxControl>
      <CheckboxIndicator />
    </CheckboxControl>
    {children ? <CheckboxLabel>{children}</CheckboxLabel> : null}
  </CheckboxRoot>
));
Checkbox.displayName = 'Checkbox';

export type CheckboxGroupProps = Omit<ChakraCheckboxGroupProps, 'onValueChange'> & {
  onChange?: (value: string[]) => void;
};

export const CheckboxGroup = forwardRef<HTMLDivElement, CheckboxGroupProps>(
  ({ onChange, ...props }, ref) => (
    <ChakraCheckboxGroup ref={ref} onValueChange={(value) => onChange?.(value)} {...props} />
  ),
);
CheckboxGroup.displayName = 'CheckboxGroup';
