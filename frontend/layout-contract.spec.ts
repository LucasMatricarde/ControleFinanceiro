import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('dashboard figma layout contract', () => {
  it('keeps the shell sized for the 1920x1080 desktop target', () => {
    const shell = read('./src/app/core/layout/shell/shell.component.ts');

    expect(shell).toContain('max-w-[1920px]');
    expect(shell).toContain('<app-sidebar class="h-full self-stretch" (logout)="onLogout()" />');
  });

  it('stretches the sidebar for full-height navigation with logout anchored at the bottom', () => {
    const sidebar = read('./src/app/core/layout/sidebar/sidebar.component.ts');

    expect(sidebar).toContain('w-[80px]');
    expect(sidebar).toContain('h-full');
    expect(sidebar).toContain('flex-1 flex-col');
    expect(sidebar).toContain('mt-auto');
  });

  it('uses the desktop dashboard rail from the figma frame', () => {
    const dashboard = read('./src/app/features/dashboard/dashboard.component.ts');

    expect(dashboard).toContain('min-w-[1304px]');
    expect(dashboard).toContain('grid grid-rows-[minmax(0,1fr)_minmax(0,1fr)]');
    expect(dashboard).toContain('grid grid-cols-[294px_minmax(0,1fr)]');
    expect(dashboard).toContain('grid grid-cols-[508px_minmax(0,1fr)]');
    expect(dashboard).toContain('grid grid-rows-[minmax(0,1fr)_168px]');
    expect(dashboard).not.toContain('w-[294px] h-[362px]');
    expect(dashboard).not.toContain('w-[613px] h-[362px]');
    expect(dashboard).not.toContain('w-[508px] h-[348px]');
    expect(dashboard).not.toContain('h-[632px]');
  });
});
