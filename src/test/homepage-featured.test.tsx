import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => <a href={to} className={className}>{children}</a>,
  };
});

import { HomePage } from '@/routes/index';

afterEach(cleanup);

function renderHome() {
  return render(<HomePage />);
}

describe('Homepage featured tool', () => {
  it('highlights HTTP Inspector as the new tool with its own gradient card', () => {
    const { container } = renderHome();

    const card = container.querySelector('a.featured-card');
    expect(card).not.toBeNull();
    expect(card?.getAttribute('href')).toBe('/http-inspector');
    expect(screen.getByText('NEW')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'HTTP Inspector' })).toBeInTheDocument();
    expect(screen.getByText(/Open a Burp Suite "Save items" XML export/)).toBeInTheDocument();
    expect(screen.getByText('Open HTTP Inspector')).toBeInTheDocument();
  });

  it('keeps HTTP Inspector out of the plain tool grid so it is not listed twice', () => {
    const { container } = renderHome();

    expect(container.querySelectorAll('a.featured-card')).toHaveLength(1);
    const plainCards = [...container.querySelectorAll('a[href="/http-inspector"]')].filter(el => !el.classList.contains('featured-card'));
    expect(plainCards).toHaveLength(0);
  });
});
