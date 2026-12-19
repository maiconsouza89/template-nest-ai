import { render, screen } from '@testing-library/react';
import { PageBody, type PageWidth } from './page-body';

function columnOf(width: PageWidth) {
  render(
    <PageBody width={width}>
      <p>Conteúdo</p>
    </PageBody>,
  );
  return screen.getByText('Conteúdo').parentElement as HTMLElement;
}

describe('PageBody', () => {
  it('CA-08 keeps a form within 760px', () => {
    expect(columnOf('form').className).toContain('max-w-190');
  });

  it('lets a list go up to 1240px', () => {
    expect(columnOf('list').className).toContain('max-w-310');
  });

  it('lets a detail go up to 1240px', () => {
    expect(columnOf('detail').className).toContain('max-w-310');
  });

  it('centers the column', () => {
    expect(columnOf('form').className).toContain('mx-auto');
  });
});
