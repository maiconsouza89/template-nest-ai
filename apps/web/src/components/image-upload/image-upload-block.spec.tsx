import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ImageUploadBlock } from './image-upload-block';

const LABELS = {
  send: 'Enviar foto',
  edit: 'Alterar foto',
  change: 'Trocar foto',
  cropTitle: 'Recortar a foto',
  saveErrorTitle: 'Não foi possível salvar a foto',
};
const NOTE = 'JPEG, PNG ou WebP, até 10 MB.';
const REFUSED = 'Use uma imagem JPEG, PNG ou WebP de até 10 MB.';
const NO_JAVASCRIPT =
  'Para enviar uma imagem, ligue o JavaScript do navegador.';

const action = vi.fn(async () => ({}));

const block = (
  props: Partial<React.ComponentProps<typeof ImageUploadBlock>> = {},
) => (
  <ImageUploadBlock
    kind="photo"
    avatar={<span data-slot="avatar">AS</span>}
    imageUrl={null}
    labels={LABELS}
    upload={action}
    remove={action}
    {...props}
  />
);

const renderBlock = (
  props: Partial<React.ComponentProps<typeof ImageUploadBlock>> = {},
) => render(block(props));

const button = (name: string) => screen.queryByRole('button', { name });

/** The text of the element that describes `element`. */
const descriptionOf = (element: HTMLElement | null) =>
  document.getElementById(element?.getAttribute('aria-describedby') ?? '')
    ?.textContent;

/** The line under the name. */
const line = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="image-upload-line"]')!;

/** Chooses `file` in the hidden field of the block. */
function choose(container: HTMLElement, file: File) {
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  fireEvent.change(input, { target: { files: [file] } });
}

/** Opens the menu of "Alterar foto": its item `name`. */
async function menuItem(name: string) {
  fireEvent.click(button('Alterar foto')!);
  return screen.findByRole('menuitem', { name });
}

describe('ImageUploadBlock', () => {
  beforeEach(() => action.mockClear());

  it('without an image, has "Enviar foto" over the avatar, described by the note, and no menu', () => {
    const { container } = renderBlock();

    const send = button('Enviar foto');
    expect(send).not.toBeNull();
    expect(descriptionOf(send)).toBe(NOTE);
    expect(send?.hasAttribute('aria-haspopup')).toBe(false);
    expect(
      container.querySelector('[data-slot="image-upload"]')?.contains(send),
    ).toBe(true);
    expect(button('Alterar foto')).toBeNull();
    expect(line(container).textContent).toBe('');
  });

  it('opens the choice of a file from "Enviar foto"', () => {
    const { container } = renderBlock();
    const input =
      container.querySelector<HTMLInputElement>('input[type=file]')!;
    const click = vi.spyOn(input, 'click');

    fireEvent.click(button('Enviar foto')!);

    expect(click).toHaveBeenCalledOnce();
  });

  it('with an image, has "Alterar foto", which opens the menu with "Trocar foto" and "Remover"', async () => {
    renderBlock({ imageUrl: 'http://bucket/ana.webp' });

    const edit = button('Alterar foto');
    expect(edit).not.toBeNull();
    expect(descriptionOf(edit)).toBe(NOTE);
    expect(button('Enviar foto')).toBeNull();

    fireEvent.click(edit!);

    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Trocar foto',
      'Remover',
    ]);
  });

  it('opens the choice of a file from "Trocar foto"', async () => {
    const { container } = renderBlock({ imageUrl: 'http://bucket/ana.webp' });
    const input =
      container.querySelector<HTMLInputElement>('input[type=file]')!;
    const click = vi.spyOn(input, 'click');

    fireEvent.click(await menuItem('Trocar foto'));

    expect(click).toHaveBeenCalledOnce();
  });

  it('removes the image from the menu, with no confirmation', async () => {
    renderBlock({ imageUrl: 'http://bucket/ana.webp' });

    const remove = await menuItem('Remover');
    await act(async () => fireEvent.click(remove));

    expect(action).toHaveBeenCalledOnce();
  });

  it('shows the refusal of the removal in the line under the name', async () => {
    const refuse = vi.fn(async () => ({ error: 'Tente de novo.' }));
    const { container } = renderBlock({
      imageUrl: 'http://bucket/ana.webp',
      remove: refuse,
    });

    const remove = await menuItem('Remover');
    await act(async () => fireEvent.click(remove));

    expect(line(container).textContent).toBe('Tente de novo.');
    expect(line(container).className).toContain('text-destructive');
  });

  it('takes JPEG, PNG and WebP in the field', () => {
    const { container } = renderBlock();

    expect(
      container.querySelector('input[type=file]')?.getAttribute('accept'),
    ).toBe('image/jpeg,image/png,image/webp');
  });

  it('shows the notice in the line, and no button, when not editable', () => {
    const { container } = renderBlock({
      imageUrl: 'http://bucket/ana.webp',
      editable: false,
      notice: 'Verifique o seu email para enviar uma foto',
    });

    expect(line(container).textContent).toBe(
      'Verifique o seu email para enviar uma foto',
    );
    expect(line(container).className).toContain('text-muted-foreground');
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(screen.getByText('AS')).toBeDefined();
  });

  it('shows only the avatar, not editable and without a notice', () => {
    const { container } = renderBlock({ editable: false });

    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(line(container).textContent).toBe('');
    expect(screen.getByText('AS')).toBeDefined();
  });

  it('has no button in the HTML of the server, and asks for JavaScript in the line', () => {
    const html = renderToString(block({ imageUrl: 'http://bucket/ana.webp' }));

    expect(html).not.toContain('<button');
    expect(html).toContain(
      `<noscript><span>${NO_JAVASCRIPT}</span></noscript>`,
    );
  });

  it.each([
    ['a GIF', new File(['gif'], 'a.gif', { type: 'image/gif' })],
    [
      'a JPEG of 11 MB',
      new File([new Uint8Array(11 * 1024 * 1024)], 'a.jpg', {
        type: 'image/jpeg',
      }),
    ],
  ])(
    'refuses %s in the line under the name, and opens no dialog',
    (_, file) => {
      const { container } = renderBlock();

      choose(container, file);

      expect(line(container).textContent).toBe(REFUSED);
      expect(line(container).className).toContain('text-destructive');
      expect(screen.queryByRole('dialog')).toBeNull();
    },
  );
});
