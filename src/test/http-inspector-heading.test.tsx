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

import { HttpInspectorPage } from '@/routes/http-inspector';

afterEach(cleanup);

describe('HTTP Inspector page explanation', () => {
  it('shows exactly one main heading naming Burp Suite XML exports', () => {
    render(<HttpInspectorPage />);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toMatch(/HTTP Inspector for Burp Suite XML exports/i);
  });

  it('shows introductory copy explaining what can be inspected', () => {
    render(<HttpInspectorPage />);

    const intro = screen.getByText(/Open a Burp Suite “Save items” XML export/i);
    expect(intro.textContent).toMatch(/headers, bodies, parameters and hosts/i);
  });
});
