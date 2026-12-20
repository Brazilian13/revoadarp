import { forwardRef, type ReactNode } from 'react';
import {
  CardRoot,
  CardBody as ChakraCardBody,
  CardHeader as ChakraCardHeader,
  CardFooter as ChakraCardFooter,
  type CardRootProps,
  type CardBodyProps,
  type CardHeaderProps,
  type CardFooterProps,
} from '@chakra-ui/react/card';

export interface CardProps extends Omit<CardRootProps, 'children'> {
  children?: ReactNode;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(({ children, ...props }, ref) => (
  <CardRoot ref={ref} {...props}>
    {children}
  </CardRoot>
));
Card.displayName = 'Card';

export const CardBody = forwardRef<HTMLDivElement, CardBodyProps>((props, ref) => (
  <ChakraCardBody ref={ref} {...props} />
));
CardBody.displayName = 'CardBody';

export const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>((props, ref) => (
  <ChakraCardHeader ref={ref} {...props} />
));
CardHeader.displayName = 'CardHeader';

export const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>((props, ref) => (
  <ChakraCardFooter ref={ref} {...props} />
));
CardFooter.displayName = 'CardFooter';
