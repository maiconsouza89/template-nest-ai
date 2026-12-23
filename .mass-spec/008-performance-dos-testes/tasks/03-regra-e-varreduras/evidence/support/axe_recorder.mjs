// Records every reading of axe in the e2e of the web, without changing the
// repository: loaded in the workers of Playwright by NODE_OPTIONS=--import,
// it wraps `AxeBuilder.prototype.analyze()`. See `axe_inventory.sh`.
//
// Each reading is one line of JSON in `$AXE_INVENTORY_DIR/<worker>.jsonl`:
// the test, the page, the theme, the width and what tells the state.
import { appendFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIR = process.env.AXE_INVENTORY_DIR;

// Only in the workers: NODE_OPTIONS reaches every Node.js process under it.
if (DIR && process.argv[1]?.endsWith('workerProcessEntry.js')) {
  mkdirSync(DIR, { recursive: true });
  const require = createRequire(path.join(process.cwd(), 'package.json'));
  const entry = require.resolve('@axe-core/playwright');
  const builders = new Set();
  for (const load of [
    async () => require(entry),
    async () => import(pathToFileURL(entry.replace(/\.js$/, '.mjs')).href),
  ]) {
    const loaded = await load();
    for (const builder of [loaded, loaded.default, loaded.AxeBuilder]) {
      if (typeof builder?.prototype?.analyze === 'function') {
        builders.add(builder);
      }
    }
  }
  if (builders.size === 0) throw new Error('AxeBuilder not found');
  const calls = new Map();
  for (const { prototype } of builders) {
    const analyze = prototype.analyze;
    prototype.analyze = async function () {
      const { test } = require('@playwright/test');
      const info = test.info();
      const title = info.titlePath.slice(1).join(' › ');
      const key = `${info.testId}`;
      const call = (calls.get(key) ?? 0) + 1;
      calls.set(key, call);
      // Settled: with what the server still streams, as the account of the
      // sidebar, and with React over the page. Else the same page gives two
      // states, by the moment of the reading.
      await this.page
        .waitForLoadState('networkidle', { timeout: 5_000 })
        .catch(() => {});
      await this.page.waitForTimeout(200);
      const state = await this.page.evaluate(readState);
      appendFileSync(
        path.join(DIR, `${process.env.TEST_WORKER_INDEX}.jsonl`),
        `${JSON.stringify({ file: path.basename(info.file), line: info.line, title, call, ...state })}\n`,
      );
      return analyze.call(this);
    };
  }
}

/** Runs in the page. */
function readState() {
  const visible = (element) =>
    element.checkVisibility({ visibilityProperty: true });
  const all = (selector) =>
    [...document.querySelectorAll(selector)].filter(visible);
  const text = (element) =>
    (element.innerText ?? element.textContent ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  const name = (element) =>
    element.getAttribute('aria-label') ??
    (element.getAttribute('aria-labelledby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map(text)
      .join(' ');
  const hovered = [...document.querySelectorAll(':hover')]
    .filter((element) =>
      element.matches('a, button, input, tr, [role^=menuitem], [role=option]'),
    )
    .at(-1);

  // What axe reads, without the text: each kind of element in sight, once.
  // Of the sidebar, which is on every page, apart.
  const kinds = { page: new Set(), sidebar: new Set() };
  for (const element of document.body.querySelectorAll('*')) {
    if (!visible(element) || element.closest('svg, script, style')) continue;
    if (element.matches('next-route-announcer')) continue;
    const kind = [
      element.tagName.toLowerCase(),
      ...[
        'type',
        'role',
        'data-slot',
        'data-state',
        'data-variant',
        'data-side',
        'aria-invalid',
        'aria-disabled',
        'aria-expanded',
        'aria-current',
        'aria-checked',
        'aria-selected',
      ].map((attribute) => {
        const value = element.getAttribute(attribute);
        // A button of a menu only gets its "false" once React takes over.
        return value === null || value === 'false'
          ? ''
          : `${attribute}=${value}`;
      }),
      element.disabled ? 'disabled' : '',
      typeof element.className === 'string' ? element.className : '',
    ]
      .filter(Boolean)
      .join(' ');
    kinds[element.closest('[data-slot=sidebar]') ? 'sidebar' : 'page'].add(
      kind,
    );
  }

  return {
    path: location.pathname,
    search: location.search,
    theme: document.documentElement.classList.contains('dark')
      ? 'escuro'
      : 'claro',
    width: window.innerWidth,
    heading: all('h1').map(text),
    open: all(
      '[role=dialog], [role=alertdialog], [role=menu], [role=listbox], [role=grid], [data-slot=tooltip-content]',
    ).map((element) => `${element.getAttribute('role') ?? 'tooltip'} ${name(element)}`.trim()),
    checked: all('[role=menuitemradio][aria-checked=true]').map(text),
    sidebar:
      all('[data-slot=sidebar][data-state]')[0]?.getAttribute('data-state') ??
      null,
    alerts: all('[data-slot=alert]').map(text),
    fieldErrors: all('[data-slot=field-error]').map(text),
    toasts: all('[data-sonner-toast]').map(text),
    hover: !hovered
      ? null
      : hovered.matches('tr')
        ? 'uma linha da lista'
        : name(hovered) || text(hovered) || hovered.tagName.toLowerCase(),
    // The CA-14 of `shell-a11y.e2e-spec.ts` breaks a contrast on purpose.
    injected: [...document.querySelectorAll('style')].some((style) =>
      style.textContent.startsWith('/* injected by the test */'),
    ),
    kinds: [...kinds.page].sort(),
    sidebarKinds: [...kinds.sidebar].sort(),
  };
}
