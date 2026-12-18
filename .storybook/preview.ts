import type { Preview } from '@storybook/react';

// Mock next/font so components using it render in Storybook without the
// Next.js font loader (which fails outside the Next.js build pipeline).
const fontMock = {
  className: 'font-mock',
  variable: '--font-mock',
  style: { fontFamily: 'sans-serif' },
};

const nextFontMock = new Proxy(
  {},
  {
    get: () => () => fontMock,
  }
);

// @ts-expect-error -- runtime mock for next/font in Storybook
if (typeof globalThis !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).__NEXT_FONT_MOCK__ = nextFontMock;
}

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
