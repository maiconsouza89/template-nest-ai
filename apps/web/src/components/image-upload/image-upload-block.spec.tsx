import { fireEvent, render, screen } from '@testing-library/react';
import { ImageUploadBlock } from './image-upload-block';

const LABELS = {
  send: 'Enviar foto',
  change: 'Trocar foto',
  cropTitle: 'Recortar a foto',
  saveErrorTitle: 'Não foi possível salvar a foto',
};
const NOTE = 'JPEG, PNG ou WebP, até 10 MB.';
const REFUSED = 'Use uma imagem JPEG, PNG ou WebP de até 10 MB.';

const action = vi.fn(async () => ({}));

function renderBlock(
  props: Partial<React.ComponentProps<typeof ImageUploadBlock>> = {},
) {
  return render(
    <ImageUploadBlock
      kind="photo"
      avatar={<span data-slot="avatar">AS</span>}
      imageUrl={null}
      labels={LABELS}
      upload={action}
      remove={action}
      {...props}
    />,
  );
}

const button = (name: string) => screen.queryByRole('button', { name });

/** Chooses `file` in the hidden field of the block. */
function choose(container: HTMLElement, file: File) {
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, { target: { files: [file] } });
}

describe('ImageUploadBlock', () => {
  it('without an image, has "Enviar foto" and the note, and no "Remover"', () => {
    renderBlock();

    expect(button('Enviar foto')).not.toBeNull();
    expect(button('Remover')).toBeNull();
    expect(screen.getByText(NOTE)).toBeDefined();
  });

  it('with an image, has "Trocar foto" and "Remover", and not "Enviar foto"', () => {
    renderBlock({ imageUrl: 'http://bucket/ana.webp' });

    expect(button('Trocar foto')).not.toBeNull();
    expect(button('Remover')).not.toBeNull();
    expect(button('Enviar foto')).toBeNull();
    expect(screen.getByText(NOTE)).toBeDefined();
  });

  it('takes JPEG, PNG and WebP in the field', () => {
    const { container } = renderBlock();

    expect(
      container.querySelector('input[type=file]')?.getAttribute('accept'),
    ).toBe('image/jpeg,image/png,image/webp');
  });

  it('shows the notice in place of the buttons and the note, when not editable', () => {
    renderBlock({
      imageUrl: 'http://bucket/ana.webp',
      editable: false,
      notice: 'Verifique o seu email para enviar uma foto',
    });

    expect(
      screen.getByText('Verifique o seu email para enviar uma foto'),
    ).toBeDefined();
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(screen.getByText('AS')).toBeDefined();
  });

  it('shows only the avatar, not editable and without a notice', () => {
    renderBlock({ editable: false });

    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(screen.getByText('AS')).toBeDefined();
  });

  it.each([
    ['a GIF', new File(['gif'], 'a.gif', { type: 'image/gif' })],
    [
      'a JPEG of 11 MB',
      new File([new Uint8Array(11 * 1024 * 1024)], 'a.jpg', {
        type: 'image/jpeg',
      }),
    ],
  ])('refuses %s in place of the note, and opens no dialog', (_, file) => {
    const { container } = renderBlock();

    choose(container, file);

    expect(screen.getByText(REFUSED)).toBeDefined();
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
