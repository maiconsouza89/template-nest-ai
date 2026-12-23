import { act, fireEvent, render, screen } from '@testing-library/react';
import { registerFromInvitation } from './actions';
import { InvitationRegisterForm } from './invitation-register-form';

// The Server Action: here, only whether the form calls it, and what it gives
// back to the form.
vi.mock('./actions', () => ({ registerFromInvitation: vi.fn() }));

const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' });

/** The message under the field of `label`, if any. */
const errorOf = (label: string) =>
  document.getElementById(`${field(label).id}-error`)?.textContent;

const submit = () =>
  act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' })),
  );

describe('InvitationRegisterForm', () => {
  beforeEach(() => {
    vi.mocked(registerFromInvitation).mockClear();
    render(
      <InvitationRegisterForm
        token="a-token"
        email="eva@example.com"
        organizationName="Acme"
      />,
    );
  });

  it('CA-23 (005-conta-redesign): asks for the name, the email of the invitation fixed', async () => {
    expect(field('Email').value).toBe('eva@example.com');
    expect(field('Email').readOnly).toBe(true);
    fireEvent.change(field('Senha'), { target: { value: 'senha-da-eva-123' } });

    await submit();

    expect(errorOf('Nome')).toBe('Informe o seu nome');
    expect(field('Nome').getAttribute('aria-invalid')).toBe('true');
    expect(registerFromInvitation).not.toHaveBeenCalled();
  });

  it('stops a short password, without sending it', async () => {
    fireEvent.change(field('Nome'), { target: { value: 'Eva Reis' } });
    fireEvent.change(field('Senha'), { target: { value: 'curta' } });

    await submit();

    expect(errorOf('Senha')).toBe('Use pelo menos 12 caracteres');
    expect(registerFromInvitation).not.toHaveBeenCalled();
  });

  it('keeps the name after a refusal of the API', async () => {
    vi.mocked(registerFromInvitation).mockResolvedValueOnce({
      values: { name: 'Edu Lima' },
      formError: 'Este convite não vale mais.',
    });
    fireEvent.change(field('Nome'), { target: { value: 'Edu Lima' } });
    fireEvent.change(field('Senha'), { target: { value: 'senha-do-edu-123' } });

    await submit();

    expect(screen.getByRole('alert').textContent).toContain(
      'Este convite não vale mais.',
    );
    expect(field('Nome').value).toBe('Edu Lima');
  });
});
