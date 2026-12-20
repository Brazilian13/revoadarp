import { forwardRef } from 'react';
import { Box, type BoxProps } from '@chakra-ui/react';

export type SurfaceCardProps = BoxProps;

export const SurfaceCard = forwardRef<HTMLDivElement, SurfaceCardProps>((props, ref) => (
  <Box
    ref={ref}
    bg="rgba(10, 18, 36, 0.82)"
    borderRadius="2xl"
    border="1px solid rgba(148, 163, 184, 0.12)"
    boxShadow="0 18px 50px rgba(2, 6, 23, 0.45)"
    {...props}
  />
));

SurfaceCard.displayName = 'SurfaceCard';
