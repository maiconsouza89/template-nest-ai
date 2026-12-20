import { buttonVariants } from './button';

describe('buttonVariants', () => {
  it('keeps the border of an outline button, also on a link with its look', () => {
    const classes = buttonVariants({ variant: 'outline', size: 'lg' }).split(
      ' ',
    );

    expect(classes).toContain('border-border');
    // Merged: the transparent border of the base would come after it in
    // the CSS and hide it in the light theme.
    expect(classes).not.toContain('border-transparent');
  });

  it('merges the classes passed in, the last one winning', () => {
    const classes = buttonVariants({ size: 'lg', className: 'h-11' }).split(
      ' ',
    );

    expect(classes).toContain('h-11');
    expect(classes).not.toContain('h-9');
  });
});
