// Leitura da árvore de seções, só leitura. Rodado por use_figma com PAGE_ID = '22:5' e depois '22:6'.
// Uma linha por nó: S (seção) ou N (outro nó), profundidade, id, tipo, nome, x, y, largura, altura (relativos ao pai), caminho.
const PAGE_ID = '22:5';
const page = await figma.getNodeByIdAsync(PAGE_ID);
await figma.setCurrentPageAsync(page);
const out = [];
function walk(n, path, depth) {
  for (const c of n.children) {
    if (c.type === 'SECTION') {
      out.push(['S', depth, c.id, c.name, Math.round(c.x), Math.round(c.y), Math.round(c.width), Math.round(c.height), path.join(' > ')].join('\t'));
      walk(c, path.concat(c.name), depth + 1);
    } else {
      out.push(['N', depth, c.id, c.type, c.name, Math.round(c.x), Math.round(c.y), Math.round(c.width), Math.round(c.height), path.join(' > ')].join('\t'));
    }
  }
}
walk(page, [], 0);
return out.join('\n');
