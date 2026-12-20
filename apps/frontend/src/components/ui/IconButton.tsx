import { forwardRef, type ReactNode } from 'react';
import { IconButton as ChakraIconButton, type IconButtonProps as ChakraIconButtonProps } from '@chakra-ui/react/button';

export type IconButtonProps = Omit<ChakraIconButtonProps, 'children'> & {
  icon?: ReactNode;
  children?: ReactNode;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon, children, ...props }, ref) => (
    <ChakraIconButton ref={ref} {...props}>
      {children ?? icon}
    </ChakraIconButton>
  ),
);
IconButton.displayName = 'IconButton';
