import { forwardRef, type ReactNode } from 'react';
import {
  RadioGroupRoot,
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemIndicator,
  RadioGroupItemText,
  type RadioGroupRootProps,
  type RadioGroupItemProps,
} from '@chakra-ui/react/radio-group';

export type RadioGroupProps = Omit<RadioGroupRootProps, 'onValueChange'> & {
  onChange?: (value: string) => void;
};

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(
  ({ onChange, ...props }, ref) => (
    <RadioGroupRoot
      ref={ref}
      onValueChange={(value) => {
        if (typeof value === 'string') {
          onChange?.(value);
        }
      }}
      {...props}
    />
  ),
);
RadioGroup.displayName = 'RadioGroup';

export type RadioProps = RadioGroupItemProps & { children?: ReactNode };

export const Radio = forwardRef<HTMLDivElement, RadioProps>(({ children, ...props }, ref) => (
  <RadioGroupItem ref={ref} {...props}>
    <RadioGroupItemControl>
      <RadioGroupItemIndicator />
    </RadioGroupItemControl>
    {children ? <RadioGroupItemText>{children}</RadioGroupItemText> : null}
  </RadioGroupItem>
));
Radio.displayName = 'Radio';
