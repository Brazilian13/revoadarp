import { forwardRef, type ComponentProps } from 'react';
import {
  FieldErrorIcon,
  FieldErrorText,
  FieldHelperText,
  FieldLabel,
  FieldPropsProvider,
  FieldRequiredIndicator,
  FieldRoot,
  type FieldErrorIconProps,
  type FieldErrorTextProps,
  type FieldHelperTextProps,
  type FieldLabelProps,
  type FieldRequiredIndicatorProps,
  type FieldRootProps,
} from '@chakra-ui/react/field';

export interface FormControlProps extends FieldRootProps {
  isInvalid?: boolean;
  isRequired?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
}

export const FormControl = forwardRef<HTMLDivElement, FormControlProps>(
  (
    {
      isInvalid,
      isRequired,
      isDisabled,
      isReadOnly,
      invalid,
      required,
      disabled,
      readOnly,
      ...rest
    },
    ref,
  ) => (
    <FieldRoot
      ref={ref}
      invalid={invalid ?? isInvalid}
      required={required ?? isRequired}
      disabled={disabled ?? isDisabled}
      readOnly={readOnly ?? isReadOnly}
      {...rest}
    />
  ),
);

FormControl.displayName = 'FormControl';

export type FormLabelProps = FieldLabelProps;
export const FormLabel = FieldLabel;

export type FormHelperTextProps = FieldHelperTextProps;
export const FormHelperText = FieldHelperText;

export type FormErrorMessageProps = FieldErrorTextProps;
export const FormErrorMessage = FieldErrorText;

export type FormErrorIconProps = FieldErrorIconProps;
export const FormErrorIcon = FieldErrorIcon;

export type FormPropsProviderProps = ComponentProps<typeof FieldPropsProvider>;
export const FormPropsProvider = FieldPropsProvider;

export type FormRequiredIndicatorProps = FieldRequiredIndicatorProps;
export const FormRequiredIndicator = FieldRequiredIndicator;
