import { isSidebarCollapsed } from './sidebar-cookie';

describe('isSidebarCollapsed', () => {
  it('is open without the cookie', () => {
    expect(isSidebarCollapsed('')).toBe(false);
    expect(isSidebarCollapsed('theme=dark')).toBe(false);
  });

  it('is collapsed with sidebar_state=false', () => {
    expect(isSidebarCollapsed('sidebar_state=false')).toBe(true);
    expect(isSidebarCollapsed('a=1; sidebar_state=false; b=2')).toBe(true);
  });

  it('is open with sidebar_state=true among other cookies', () => {
    expect(isSidebarCollapsed('a=1; sidebar_state=true; b=2')).toBe(false);
  });

  it('reads no other cookie that ends in the same name', () => {
    expect(isSidebarCollapsed('old_sidebar_state=false')).toBe(false);
    expect(isSidebarCollapsed('sidebar_state=falsey')).toBe(false);
  });
});
