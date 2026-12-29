// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterForm } from './FilterForm';

afterEach(cleanup);

describe('read-only admin filters', () => {
  it('accepts the persisted correlation identifier length', async () => {
    const onApply = vi.fn();
    render(
      <FilterForm
        fields={[{ key: 'correlationId', label: 'Correlation ID', maxLength: 160 }]}
        params={new URLSearchParams()}
        onApply={onApply}
      />,
    );
    const correlation = 'a'.repeat(160);
    await userEvent.setup().type(screen.getByLabelText('Correlation ID'), correlation + '{Enter}');
    expect(onApply).toHaveBeenCalledWith({ correlationId: correlation });
  });

  it('preserves precise UTC boundaries when another filter changes', async () => {
    const onApply = vi.fn();
    const from = '2026-09-18T12:34:56.789Z';
    render(
      <FilterForm
        fields={[
          { key: 'from', label: 'From (UTC)', type: 'datetime-local' },
          { key: 'action', label: 'Action' },
        ]}
        params={new URLSearchParams({ from })}
        onApply={onApply}
      />,
    );
    await userEvent.setup().type(screen.getByLabelText('Action'), 'users.view{Enter}');
    expect(onApply).toHaveBeenLastCalledWith({ from, action: 'users.view' });
  });

  it('submits keyboard edits and clears every field together', async () => {
    const onApply = vi.fn();
    render(
      <FilterForm
        fields={[
          { key: 'action', label: 'Action' },
          { key: 'targetKey', label: 'Target' },
        ]}
        params={new URLSearchParams('targetKey=42')}
        onApply={onApply}
      />,
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Action'), 'users.view{Enter}');
    expect(onApply).toHaveBeenLastCalledWith({ action: 'users.view', targetKey: '42' });
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onApply).toHaveBeenLastCalledWith({ action: '', targetKey: '' });
  });
});
