import { createElement, forwardRef, type ElementType } from 'react';
import { Button as ChakraButton, type ButtonProps as ChakraButtonProps } from '@chakra-ui/react/button';

type LinkLikeProps = {
  to?: string;
  href?: string;
  target?: string;
  rel?: string;
  replace?: boolean;
  state?: unknown;
};

export type ButtonProps = ChakraButtonProps &
  LinkLikeProps & {
    isLoading?: ChakraButtonProps['loading'];
    as?: ElementType | string;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => {
  const { isLoading, loading, as: asElement, children, href, to, target, rel, replace, state, ...rest } = props;
  const buttonProps: ChakraButtonProps = {
    ...rest,
    loading: loading ?? isLoading,
  };

  if (asElement) {
    const childProps: Record<string, unknown> = {};
    if (typeof to !== 'undefined') childProps.to = to;
    if (typeof href !== 'undefined') childProps.href = href;
    if (typeof target !== 'undefined') childProps.target = target;
    if (typeof rel !== 'undefined') childProps.rel = rel;
    if (typeof replace !== 'undefined') childProps.replace = replace;
    if (typeof state !== 'undefined') childProps.state = state;

    return (
      <ChakraButton ref={ref} asChild {...buttonProps}>
        {createElement(asElement as ElementType, childProps, children)}
      </ChakraButton>
    );
  }

  return (
    <ChakraButton ref={ref} {...buttonProps}>
      {children}
    </ChakraButton>
  );
});
Button.displayName = 'Button';
