import { act, fireEvent, render, screen } from '@testing-library/react';
import { invitationsStepAction } from './actions';
import { InvitationsStepForm } from './invitations-step-form';

// The Server Action: here, only what it gives back to the form.
vi.mock('./actions', () => ({ invitationsStepAction: vi.fn() }));

const emails = () => screen.getByLabelText<HTMLTextAreaElement>('Emails');

/** The alert at the top of the form, if any. */
const formAlert = () =>
  document.querySelector<HTMLElement>('[data-slot="alert"]');

describe('InvitationsStepForm', () => {
  it('CA-62 (007-layout-moderno): "Pular por agora" leads to the step Primeira tarefa, sending nothing', () => {
    render(<InvitationsStepForm organizationId="acme" />);

    // A link, and not a button of the form.
    expect(
      screen
        .getByRole('link', { name: 'Pular por agora' })
        .getAttribute('href'),
    ).toBe('/getting-started?step=task');
  });

  it('keeps the emails the API refused in the field, which tells them, with why in the alert', async () => {
    vi.mocked(invitationsStepAction).mockResolvedValue({
      values: { emails: 'bia@example.com', role: 'member' },
      formError: 'Este email já é de um membro da organização',
      notInvited: 'Não foi possível convidar: bia@example.com',
    });
    render(<InvitationsStepForm organizationId="acme" />);
    fireEvent.change(emails(), {
      target: { value: 'caio@example.com, bia@example.com' },
    });

    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Enviar convites' })),
    );

    expect(emails().value).toBe('bia@example.com');
    expect(document.getElementById(`${emails().id}-error`)?.textContent).toBe(
      'Não foi possível convidar: bia@example.com',
    );
    expect(formAlert()?.textContent).toContain(
      'Este email já é de um membro da organização',
    );
  });
});
