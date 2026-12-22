import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { toast } from 'sonner';
import { NoticeToast } from './notice-toast';

vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
// The query of the page, as Next reads it: here, the one of the window.
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const at = (url: string) => window.history.replaceState(null, '', url);

beforeEach(() => {
  vi.mocked(toast.success).mockClear();
});

describe('NoticeToast', () => {
  it('shows the toast, then takes only its params out of the URL', () => {
    at('/tasks?q=relat&notice=task-deleted&title=Agendar#top');

    render(
      <NoticeToast
        message="Tarefa Agendar excluída"
        params={['notice', 'title']}
      />,
    );

    expect(toast.success).toHaveBeenCalledTimes(1);
    const [content] = vi.mocked(toast.success).mock.calls[0];
    const { getByRole } = render(<>{content}</>);
    expect(getByRole('status').textContent).toBe('Tarefa Agendar excluída');
    expect(`${location.pathname}${location.search}${location.hash}`).toBe(
      '/tasks?q=relat#top',
    );
  });

  it('shows nothing when the URL no longer has the notice', () => {
    at('/tasks?q=relat');

    render(
      <NoticeToast
        message="Tarefa Agendar excluída"
        params={['notice', 'title']}
      />,
    );

    expect(toast.success).not.toHaveBeenCalled();
    expect(`${location.pathname}${location.search}`).toBe('/tasks?q=relat');
  });

  it('renders the alert of the page on the server, only for a browser without JavaScript', () => {
    at('/account');

    const html = renderToString(
      <NoticeToast message="Perfil salvo" params={['notice']} />,
    );

    expect(html).toMatch(
      /^<noscript>.*role="status".*Perfil salvo.*<\/noscript>$/,
    );
  });
});
