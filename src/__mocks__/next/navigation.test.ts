import { render, screen, fireEvent, act } from '@testing-library/react';
import { usePathname, useRouter } from 'next/navigation';
import MobileNav from '@/components/mobile-nav';

jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
  useRouter: jest.fn(),
}));

const mockUsePathname = usePathname as jest.Mock;
const mockUseRouter = useRouter as jest.Mock;

describe('Mobile navigation drawer', () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue('/dashboard');
    mockUseRouter.mockReturnValue({ push: jest.fn(), replace: jest.fn() });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('opens the drawer when the hamburger menu is clicked', () => {
    render(<MobileNav />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes the drawer when the close button is clicked', () => {
    render(<MobileNav />);

    fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close navigation menu/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the drawer when the route changes', () => {
    const { rerender } = render(<MobileNav />);

    fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    mockUsePathname.mockReturnValue('/settings');
    rerender(<MobileNav />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the drawer when the Escape key is pressed', () => {
    render(<MobileNav />);

    fireEvent.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
