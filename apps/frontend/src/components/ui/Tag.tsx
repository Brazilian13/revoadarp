import { forwardRef, type ReactNode } from 'react';
import {
  TagRoot,
  TagLabel,
  type TagRootProps,
} from '@chakra-ui/react/tag';

export type TagProps = TagRootProps & { children?: ReactNode };

export const Tag = forwardRef<HTMLSpanElement, TagProps>(({ children, ...props }, ref) => (
  <TagRoot ref={ref} {...props}>
    {children ? <TagLabel>{children}</TagLabel> : null}
  </TagRoot>
));
Tag.displayName = 'Tag';
