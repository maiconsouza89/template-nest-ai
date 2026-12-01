#!/usr/bin/env node
/**
 * Audita um diretório de ADRs (formato MADR minimal).
 *
 * Uso:
 *     node audit.mjs <caminho/para/docs/adr>            # audita
 *     node audit.mjs <caminho/para/docs/adr> --index    # audita e regenera index.md
 *
 * Verifica só o que é mecânico e determinístico: nome de arquivo, front-matter,
 * ciclo de status, numeração e integridade das cadeias de supersede.
 *
 * Seções e chaves obrigatórias vêm do `assets/template.md` da skill (menos as
 * listadas em OPTIONAL_SECTIONS, checadas só quando presentes). O template fica
 * só na skill, e não no acervo, para não haver duas cópias que divergem. Sem ele,
 * cai no conjunto padrão.
 *
 * Só módulos nativos do Node (22+): roda em qualquer repositório, sem instalar nada.
 * Sai com código 1 se houver erro, 0 se só houver aviso (ou nada).
 */

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const USAGE = `Uso:
    node audit.mjs <caminho/para/docs/adr>            # audita
    node audit.mjs <caminho/para/docs/adr> --index    # audita e regenera index.md`;

const STATUSES = new Set(['proposed', 'accepted', 'rejected', 'superseded', 'deprecated']);
const FILENAME_RE = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const H1_RE = /^#\s+(\d{4})\.\s+(\S.*)$/m;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FM_RE = /^---\n([\s\S]*?)\n---\n/;
const TEMPLATE = resolve(import.meta.dirname, '..', 'assets', 'template.md');

const CONTEXT = '## Contexto e problema';
const OPTIONS = '## Opções consideradas';
const CONSEQUENCES = '## Consequências';
const REFERENCES = '## Referências';

const DEFAULT_SECTIONS = [CONTEXT, OPTIONS, '## Decisão', CONSEQUENCES];
const DEFAULT_FM_KEYS = ['status', 'date', 'title', 'description', 'supersedes', 'superseded-by'];

// Seções que o template traz mas que nem todo ADR precisa ter.
const OPTIONAL_SECTIONS = new Set([REFERENCES]);

const URL_RE = /https?:\/\/\S+/;
const CONSULTED_RE = /[Cc]onsultado em (\d{4}-\d{2}-\d{2})/;
const BULLET_RE = /^\s*[-*]\s+\S.*$/gm;

const INDEX_NAME = 'index.md';
const INDEX_MARKER = '<!-- Gerado por scripts/audit.mjs --index. Não edite à mão. -->';
const SKIP = new Set(['readme.md', INDEX_NAME]);

const errors = [];
const warnings = [];
const err = (file, msg) => errors.push([file, msg]);
const warn = (file, msg) => warnings.push([file, msg]);

/** Lê como texto com quebra `\n` e sem BOM: arquivo salvo com CRLF (Windows/WSL) não pode quebrar o parse. */
const readText = (path) => readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Posição de `heading` como linha inteira (não citação no meio do texto), a partir de `from`; -1 se não há. */
function headingAt(text, heading, from = 0) {
  const re = new RegExp(`^${escapeRe(heading)}[ \t]*$`, 'gm');
  re.lastIndex = from;
  return re.exec(text)?.index ?? -1;
}

const hasHeading = (text, heading) => headingAt(text, heading) > -1;

/** Valor YAML entre aspas: tira só o par que envolve o valor, e `''` vira `'` dentro de aspas simples. */
function unquote(value) {
  const m = /^(['"])(.*)\1$/.exec(value);
  if (!m) return value;
  return m[1] === "'" ? m[2].replaceAll("''", "'") : m[2];
}

/** Os números do `supersedes`: um ADR pode substituir vários ("0005, 0019"). */
function supersedesOf(fm) {
  return (fm.supersedes ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean);
}

/** Front-matter chave: valor raso. Retorna null se ausente/malformado. */
function parseFrontMatter(text) {
  const m = FM_RE.exec(text);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon < 0) return null;
    data[line.slice(0, colon).trim()] = unquote(line.slice(colon + 1).trim());
  }
  return data;
}

function requiredSectionsAndFmKeys() {
  if (!existsSync(TEMPLATE)) return [DEFAULT_SECTIONS, DEFAULT_FM_KEYS];
  const tplText = readText(TEMPLATE);
  const found = (tplText.match(/^##\s+.+$/gm) ?? []).map((s) => s.trim());
  const fm = parseFrontMatter(tplText);
  return [found.length ? found : DEFAULT_SECTIONS, fm ? Object.keys(fm) : DEFAULT_FM_KEYS];
}

function sectionBody(text, heading, allHeadings) {
  let start = headingAt(text, heading);
  if (start < 0) return '';
  start += heading.length;
  const ends = allHeadings.map((h) => headingAt(text, h, start)).filter((i) => i > -1);
  return ends.length ? text.slice(start, Math.min(...ends)) : text.slice(start);
}

const bulletsOf = (text) => text.match(BULLET_RE) ?? [];

/**
 * Índice em ordem numérica, derivado só do front-matter.
 *
 * Gerado em vez de mantido à mão porque um índice manual descola do acervo no
 * primeiro ADR que alguém esquece de listar, e um índice que mente é pior que
 * índice nenhum, já que ninguém confere.
 */
function renderIndex(adrs) {
  const lines = ['# ADRs', '', INDEX_MARKER, '', '| # | decisão | status | data |', '|---|---|---|---|'];
  for (const [number, adr] of adrs) {
    const { fm } = adr;
    // `|` no título abriria uma coluna a mais na tabela.
    const title = (fm.title || adr.h1Title || '(sem título)').replaceAll('|', '\\|');
    lines.push(`| [${number}](${adr.name}) | ${title} | ${adr.status} | ${fm.date ?? ''} |`);
  }
  return lines.join('\n') + '\n';
}

function auditFile(name, text, sections, fmKeys) {
  const m = FILENAME_RE.exec(name);
  if (!m) {
    err(name, 'nome fora do padrão NNNN-titulo-com-hifens.md');
    return null;
  }
  const number = m[1];

  const fm = parseFrontMatter(text);
  if (fm === null) {
    err(name, 'front-matter ausente ou malformado (bloco --- ... --- no topo)');
    return null;
  }

  for (const key of fmKeys) {
    if (!(key in fm)) err(name, `front-matter sem a chave \`${key}\` (mantenha-a mesmo vazia)`);
  }

  const status = fm.status ?? '';
  if (!STATUSES.has(status)) {
    err(name, `status \`${status}\` inválido; use um de: ${[...STATUSES].sort().join(', ')}`);
  }

  const date = fm.date ?? '';
  if (date && !DATE_RE.test(date)) err(name, `date \`${date}\` fora do formato ISO AAAA-MM-DD`);

  const h1 = H1_RE.exec(text);
  let h1Title = '';
  if (!h1) {
    err(name, 'sem título `# NNNN. Decisão em voz ativa` no corpo');
  } else {
    h1Title = h1[2].trim();
    if (h1[1] !== number) {
      err(name, `número do título (\`${h1[1]}\`) diverge do nome do arquivo (\`${number}\`)`);
    }
  }

  for (const section of sections) {
    if (!OPTIONAL_SECTIONS.has(section) && !hasHeading(text, section)) {
      err(name, `seção obrigatória ausente: \`${section}\``);
    }
  }

  // Orçamento de tamanho: aviso, não erro: o limite é de leitura, não de sintaxe.
  // As seções são localizadas por nome, nunca por posição: o template pode
  // ganhar seções novas (Referências) sem que o orçamento passe a medir a errada.
  const ctxH = sections.includes(CONTEXT) ? CONTEXT : sections[0];
  const optH = sections.includes(OPTIONS) ? OPTIONS : sections[1];
  const conH = sections.includes(CONSEQUENCES) ? CONSEQUENCES : sections.at(-1);

  const ctx = sectionBody(text, ctxH, sections).trim();
  const nSentences = ctx.split(/[.!?]\s/).filter((s) => s.trim()).length;
  if (nSentences > 5) {
    warn(name, `Contexto com ~${nSentences} frases (orçamento: 5); decisões embaralhadas?`);
  }
  for (const [heading, limit, label] of [
    [optH, 4, 'opções'],
    [conH, 5, 'consequências'],
  ]) {
    const n = bulletsOf(sectionBody(text, heading, sections)).length;
    if (n > limit) warn(name, `${n} ${label} (orçamento: ${limit})`);
  }

  // Referências: opcional, mas se existir tem que ser utilizável.
  if (hasHeading(text, REFERENCES)) {
    const refs = sectionBody(text, REFERENCES, sections);
    const bullets = bulletsOf(refs);
    if (!bullets.length) {
      err(name, 'seção `## Referências` sem nenhuma fonte; cite as fontes ou apague a seção');
    }
    for (const b of bullets) {
      if (!URL_RE.test(b)) err(name, `referência sem URL: ${b.trim().slice(0, 60)}`);
    }
    if (!CONSULTED_RE.test(refs)) {
      warn(name, '`## Referências` sem `Consultado em AAAA-MM-DD`: fato externo envelhece');
    }
  }

  // Travessão: aviso, não erro: registros antigos não quebram por estilo.
  const nDash = text.split('—').length - 1;
  if (nDash) warn(name, `${nDash} travessão(ões) '—' no texto; use dois-pontos, vírgula ou ponto`);

  return { number, adr: { name, fm, status, h1Title } };
}

/** Cadeias de supersede: os dois lados ou nenhum. */
function auditSupersedeChains(adrs) {
  for (const [number, { name, fm, status }] of adrs) {
    const supBy = fm['superseded-by'] ?? '';

    if (status === 'superseded' && !supBy) {
      err(name, 'status `superseded` sem `superseded-by`; a cadeia fica sem saída');
    }
    if (supBy) {
      if (status !== 'superseded') {
        err(name, `tem \`superseded-by: ${supBy}\` mas status é \`${status}\`, deveria ser \`superseded\``);
      }
      const target = adrs.get(supBy);
      if (!target) {
        err(name, `\`superseded-by: ${supBy}\` aponta para um ADR que não existe`);
      } else if (!supersedesOf(target.fm).includes(number)) {
        err(name, `cadeia de um lado só: ${supBy} não inclui ${number} em \`supersedes\``);
      }
    }
    // Supersede só vale com o ADR novo aceito: um `proposed` que já marcasse o
    // antigo como `superseded` deixaria o tema sem decisão válida se fosse recusado.
    if (supersedesOf(fm).length && (status === 'proposed' || status === 'rejected')) {
      err(name, `tem \`supersedes\` com status \`${status}\`; preencha os dois lados só ao aceitar o ADR novo`);
    }
    for (const old of supersedesOf(fm)) {
      const target = adrs.get(old);
      if (!target) {
        err(name, `\`supersedes\` cita o ${old}, que não existe`);
        continue;
      }
      if ((target.fm['superseded-by'] ?? '') !== number) {
        err(name, `cadeia de um lado só: ${old} não declara \`superseded-by: "${number}"\``);
      }
      if (target.status !== 'superseded') {
        err(name, `supersede o ${old}, mas o ${old} está como \`${target.status}\``);
      }
    }
  }
}

function main(argv) {
  const writeIndex = argv.includes('--index');
  const args = argv.filter((a) => a !== '--index');
  if (args.length !== 1) {
    console.log(USAGE);
    return 2;
  }
  const adrDir = args[0];
  if (!existsSync(adrDir) || !statSync(adrDir).isDirectory()) {
    console.log(`erro: ${adrDir} não é um diretório`);
    return 2;
  }

  const [sections, fmKeys] = requiredSectionsAndFmKeys();

  const files = readdirSync(adrDir)
    .filter((n) => n.endsWith('.md') && !SKIP.has(n.toLowerCase()) && statSync(join(adrDir, n)).isFile())
    .sort();
  if (!files.length) {
    console.log(`Nenhum ADR em ${adrDir}.`);
    return 0;
  }

  const results = files
    .map((name) => auditFile(name, readText(join(adrDir, name)), sections, fmKeys))
    .filter(Boolean);
  // `files` vem ordenado e só nomes NNNN-... chegam aqui: os mapas já estão em ordem numérica.
  const adrs = new Map(results.map((r) => [r.number, r.adr]));

  for (const [number, dups] of Map.groupBy(results, (r) => r.number)) {
    if (dups.length > 1) {
      err(dups.map((r) => r.adr.name).join(', '), `número ${number} duplicado; números nunca se repetem`);
    }
  }

  auditSupersedeChains(adrs);

  const missing = [];
  for (let n = 1; n <= Number([...adrs.keys()].at(-1) ?? 0); n++) {
    const padded = String(n).padStart(4, '0');
    if (!adrs.has(padded)) missing.push(padded);
  }
  if (missing.length) warn('-', `buracos na numeração: ${missing.join(', ')} (ok se foram apagados)`);

  // Índice: sempre comparado, escrito só com --index. Assim a auditoria acusa
  // o índice velho sem alterar o repo de quem só quis auditar.
  const indexPath = join(adrDir, INDEX_NAME);
  const expected = renderIndex(adrs);
  const current = existsSync(indexPath) ? readText(indexPath) : null;
  if (writeIndex) {
    if (current !== expected) {
      writeFileSync(indexPath, expected, 'utf8');
      console.log(`index.md regenerado (${indexPath})\n`);
    } else {
      console.log('index.md já estava atualizado\n');
    }
  } else if (current === null) {
    warn(INDEX_NAME, 'não existe; rode `node audit.mjs <dir> --index`');
  } else if (current !== expected) {
    warn(INDEX_NAME, 'desatualizado em relação ao front-matter; rode `node audit.mjs <dir> --index`');
  }

  console.log(`${files.length} ADR(s) em ${adrDir}\n`);
  for (const [label, items] of [
    ['ERROS', errors],
    ['AVISOS', warnings],
  ]) {
    if (!items.length) continue;
    console.log(`${label} (${items.length}):`);
    for (const [f, msg] of items) console.log(`  ${f}: ${msg}`);
    console.log();
  }
  if (!errors.length && !warnings.length) console.log('Tudo consistente.');
  return errors.length ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
