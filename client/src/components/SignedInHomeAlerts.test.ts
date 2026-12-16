import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));
vi.mock('@/_core/hooks/useAuth', () => ({ useAuth: useAuthMock }));

import { SignedInHomeAlerts } from './SignedInHomeAlerts';

it('does not render owned-precon alert content for signed-out visitors', () => {
  useAuthMock.mockReturnValue({ user: null, loading: false });
  const markup = renderToStaticMarkup(createElement(SignedInHomeAlerts, {
    spoilerRadar: {
      updatedAt: '2026-12-15',
      highlights: [{
        name: 'Private tailored mechanic',
        type_line: 'New Mechanic · Pair with Doom Prevails [MSC]',
      }],
    },
  }));

  expect(markup).toBe('');
  expect(markup).not.toContain('Doom Prevails');
});
