import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TawkChat } from '../components/TawkChat';

const state = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => state.pathname,
}));

afterEach(() => {
  cleanup();
  document.getElementById('company-tawk-chat')?.remove();
  delete window.Tawk_API;
  state.pathname = '/';
});

describe('Tawk chat privacy', () => {
  it('loads the supplied widget once on public pages', () => {
    const view = render(<TawkChat />);
    expect(document.getElementById('company-tawk-chat')).toHaveAttribute('src', 'https://embed.tawk.to/6b202fa4e4485743c11abb37/1k9qrk7o3');
    expect(window.Tawk_API!.autoStart).toBe(true);
    const start = vi.fn();
    window.Tawk_API!.start = start;
    state.pathname = '/about';
    view.rerender(<TawkChat />);
    expect(start).toHaveBeenCalledWith({ showWidget: true });
    expect(document.querySelectorAll('#company-tawk-chat')).toHaveLength(1);
  });

  it.each(['/admin', '/admin/settings', '/auth', '/reset-password'])('does not load chat on %s', (path) => {
    state.pathname = path;
    render(<TawkChat />);
    expect(document.getElementById('company-tawk-chat')).toBeNull();
  });

  it('hides and disconnects chat when navigating into the private workspace', () => {
    const view = render(<TawkChat />);
    const hideWidget = vi.fn();
    const shutdown = vi.fn();
    Object.assign(window.Tawk_API!, { hideWidget, shutdown });
    state.pathname = '/auth';
    view.rerender(<TawkChat />);
    expect(hideWidget).toHaveBeenCalledOnce();
    expect(shutdown).toHaveBeenCalledOnce();
  });
});