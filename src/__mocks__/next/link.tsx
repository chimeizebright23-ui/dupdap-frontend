import React from 'react';

type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string | { pathname?: string; query?: Record<string, string> };
  children?: React.ReactNode;
};

const NextLink = React.forwardRef<HTMLAnchorElement, LinkProps>(
  ({ href, children, ...rest }, ref) => {
    const resolvedHref =
      typeof href === 'string'
        ? href
        : `${href.pathname ?? ''}${
            href.query
              ? `?${new URLSearchParams(href.query).toString()}`
              : ''
          }`;

    return (
      <a ref={ref} href={resolvedHref} {...rest}>
        {children}
      </a>
    );
  }
);

NextLink.displayName = 'NextLink';

export default NextLink;
