// Gera frames.tsv (página, node id, quadro, funcionalidade, fluxo) a partir de FLOWS (organize.js) e das listas de antes.
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/organize.js', 'utf8');
const FLOWS = eval('(' + src.slice(src.indexOf('const FLOWS = ') + 14, src.indexOf('};\n', src.indexOf('const FLOWS = ')) + 1) + ')');
const rows = [['página', 'node id', 'quadro', 'funcionalidade', 'fluxo']];
for (const [pageId, file, label] of [['22:5', 'base-desktop.json', 'Telas no computador'], ['22:6', 'base-mobile.json', 'Telas no celular']]) {
  const base = JSON.parse(fs.readFileSync(__dirname + '/' + file, 'utf8'));
  const byBase = new Map(base.map(b => [b[1].split(' / ').slice(0, 2).join(' / '), b]));
  for (const [feature, flows] of FLOWS[pageId]) for (const [flow, names] of flows) for (const n of names) {
    const b = byBase.get(n);
    rows.push([label, b[0], b[1], feature, flow]);
  }
}
fs.writeFileSync(__dirname + '/frames.tsv', rows.map(r => r.join('\t')).join('\n') + '\n');
console.log(rows.length - 1);
