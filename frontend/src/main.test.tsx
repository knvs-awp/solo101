import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('main', () => {
  beforeEach(() => {
    // main.tsx runs on import, so each test needs a fresh module and a clean dom
    vi.resetModules();
    document.body.innerHTML = '';
  });

  it('mounts the app into the #root element', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    window.history.pushState({}, '', '/');

    await import('./main');

    const heading = await screen.findByRole('heading', { level: 1, name: 'Home' });
    expect(document.getElementById('root')).toContainElement(heading);
  });

  it('throws a clear error when #root is missing', async () => {
    await expect(import('./main')).rejects.toThrow('root element not found');
  });
});
