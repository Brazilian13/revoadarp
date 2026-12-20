import { forwardRef, type ReactNode } from 'react';
import {
  AvatarRoot,
  AvatarImage,
  AvatarFallback,
  type AvatarRootProps,
} from '@chakra-ui/react/avatar';

export interface AvatarProps extends Omit<AvatarRootProps, 'children'> {
  src?: string | null;
  name?: string | null;
  children?: ReactNode;
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, name, children, ...props }, ref) => (
    <AvatarRoot ref={ref} {...props}>
      {src ? <AvatarImage src={src} alt={name ?? undefined} /> : null}
      <AvatarFallback name={name ?? undefined}>
        {children ?? (name ? name.charAt(0) : null)}
      </AvatarFallback>
    </AvatarRoot>
  ),
);
Avatar.displayName = 'Avatar';
