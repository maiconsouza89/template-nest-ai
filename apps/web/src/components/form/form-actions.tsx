/**
 * The buttons at the end of the form of a page, side by side: 44px tall on
 * the phone, to tap; the computer keeps their heights.
 */
export function FormActions({ children }: { children: React.ReactNode }) {
  return (
    <div data-slot="form-actions" className="flex gap-2 max-md:*:h-11">
      {children}
    </div>
  );
}
