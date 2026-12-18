import { vi } from 'vitest';

export const useRouter = vi.fn(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
}));

export const usePathname = vi.fn(() => '/dashboard');
export const useSearchParams = vi.fn(() => new URLSearchParams());
export const useParams = vi.fn(() => ({}));
export const redirect = vi.fn();

export const createSearchParamsMock = (query?: string | Record<string, string>) => {
  if (!query) return new URLSearchParams();
  if (typeof query === 'string') return new URLSearchParams(query);
  return new URLSearchParams(query);
};

export default { useRouter, usePathname, useSearchParams, useParams, redirect, createSearchParamsMock };
