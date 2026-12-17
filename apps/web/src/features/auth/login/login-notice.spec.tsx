import { render, screen } from '@testing-library/react';
import {
  ACCOUNT_DELETED_NOTICE,
  PASSWORD_RESET_NOTICE,
  REGISTERED_NOTICE,
} from '@/lib/navigation';
import { LoginNotice } from './login-notice';

/** The notice of the login for `?notice=<notice>`, rendered. */
async function renderNotice(notice?: string) {
  render(
    await LoginNotice({
      searchParams: Promise.resolve(notice === undefined ? {} : { notice }),
    }),
  );
}

describe('LoginNotice', () => {
  it.each([
    [REGISTERED_NOTICE, 'Conta criada. Entre com sua senha'],
    [PASSWORD_RESET_NOTICE, 'Senha alterada. Entre com a senha nova'],
    [ACCOUNT_DELETED_NOTICE, 'Sua conta foi excluída'],
  ])('tells %s', async (notice, title) => {
    await renderNotice(notice);

    expect(screen.getByRole('status').textContent).toBe(title);
  });

  it.each([undefined, 'unknown', '__proto__'])(
    'tells nothing for %s',
    async (notice) => {
      await renderNotice(notice);

      expect(screen.queryByRole('status')).toBeNull();
    },
  );
});
