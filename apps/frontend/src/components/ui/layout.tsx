import { forwardRef } from 'react';
import {
  Stack as ChakraStack,
  VStack as ChakraVStack,
  HStack as ChakraHStack,
  type StackProps as ChakraStackProps,
} from '@chakra-ui/react/stack';
import {
  SimpleGrid as ChakraSimpleGrid,
  type SimpleGridProps as ChakraSimpleGridProps,
} from '@chakra-ui/react/simple-grid';

export type StackProps = ChakraStackProps & { spacing?: ChakraStackProps['gap'] };

export const Stack = forwardRef<HTMLDivElement, StackProps>(({ spacing, gap, ...rest }, ref) => (
  <ChakraStack ref={ref} gap={gap ?? spacing} {...rest} />
));
Stack.displayName = 'Stack';

export type VStackProps = StackProps;

export const VStack = forwardRef<HTMLDivElement, VStackProps>(({ spacing, gap, ...rest }, ref) => (
  <ChakraVStack ref={ref} gap={gap ?? spacing} {...rest} />
));
VStack.displayName = 'VStack';

export type HStackProps = StackProps;

export const HStack = forwardRef<HTMLDivElement, HStackProps>(({ spacing, gap, ...rest }, ref) => (
  <ChakraHStack ref={ref} gap={gap ?? spacing} {...rest} />
));
HStack.displayName = 'HStack';

export type SimpleGridProps = ChakraSimpleGridProps & {
  spacing?: ChakraSimpleGridProps['gap'];
};

export const SimpleGrid = forwardRef<HTMLDivElement, SimpleGridProps>(({ spacing, gap, ...rest }, ref) => (
  <ChakraSimpleGrid ref={ref} gap={gap ?? spacing} {...rest} />
));
SimpleGrid.displayName = 'SimpleGrid';
