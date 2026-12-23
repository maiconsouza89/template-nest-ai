import { act, fireEvent, render, screen } from '@testing-library/react';
import { saveProfileAction } from './actions';
import { ProfileForm } from './profile-form';

vi.mock('./actions', () => ({
  saveProfileAction: vi.fn(async () => ({ values: { name: '' } })),
}));

const renderForm = (name: string | null) =>
  render(<ProfileForm name={name} email="ana@example.com" />);

// Only an input: the card is a region of the same name.
const fieldOf = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' });
const nameField = () => fieldOf('Nome');
const save = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Salvar' });
const type = (value: string) =>
  fireEvent.input(nameField(), { target: { value } });

describe('ProfileForm', () => {
  it('CA-26 (005-conta-redesign): is empty for an account without a name, and Salvar waits for one', () => {
    renderForm(null);

    expect(nameField().value).toBe('');
    expect(save().disabled).toBe(true);

    type('Ana');
    expect(save().disabled).toBe(false);

    type('');
    expect(save().disabled).toBe(true);
  });

  it('asks for an empty name in the field and in the alert, and sends nothing', async () => {
    const { container } = renderForm('Ana Souza');

    type('');
    await act(async () => fireEvent.click(save()));

    expect(
      container.querySelector('[data-slot="field-error"]')?.textContent,
    ).toBe('Informe o seu nome');
    expect(screen.getByRole('link').textContent).toBe(
      'Nome: Informe o seu nome',
    );
    expect(
      screen.getByText('Corrija o campo para salvar o perfil'),
    ).toBeDefined();
    expect(saveProfileAction).not.toHaveBeenCalled();
  });

  it('stops the name at the 100 characters of the API', () => {
    renderForm(null);

    expect(nameField().maxLength).toBe(100);
  });

  it('shows the email only to read', () => {
    renderForm(null);

    const email = fieldOf('Email');
    expect(email.value).toBe('ana@example.com');
    expect(email.disabled).toBe(true);
    expect(
      screen.getByText('Ainda não é possível trocar o email.'),
    ).toBeDefined();
  });
});
