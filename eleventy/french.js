'use strict';

const fs = require('fs');
const path = require('path');

// French shelf. Sources live in src/fr/, outside src/content/, so the Church
// Slavonic scripts and the CU text hook never see them. Each file is fed to
// the build as a virtual template at fr/<rel>.md and comes out at /fr/<rel>/
// with the usual layouts. Everything French is in this module and fr.css;
// removing them (and the register line in .eleventy.js) removes the shelf.

const FR_ROOT = path.join(__dirname, '../src/fr');

// Recursive list of .md files under dir, relative to FR_ROOT, sorted.
function listMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listMarkdown(abs));
    else if (entry.name.endsWith('.md')) out.push(path.relative(FR_ROOT, abs));
  }
  return out.sort();
}

// Folder defaults, same convention as directory data in src/content:
// src/fr/a/b/b.json applies to files in a/b/ and below. Deeper folders win.
function folderDefaults(rel) {
  const defaults = {};
  const read = (file) => fs.existsSync(file) && Object.assign(defaults, JSON.parse(fs.readFileSync(file, 'utf8')));
  read(path.join(FR_ROOT, 'fr.json'));
  let dir = FR_ROOT;
  for (const name of path.dirname(rel).split(path.sep).filter((d) => d !== '.')) {
    dir = path.join(dir, name);
    read(path.join(dir, `${name}.json`));
  }
  defaults.lang = 'fr';
  defaults.ornamentManifest = 'fr/manifest.json';
  return defaults;
}

// Adds each default the front matter lacks as a top-level `key: <JSON>` line
// (JSON is valid YAML). Keys already in the front matter win.
function withDefaults(src, defaults) {
  const fm = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const head = fm ? fm[1] : '';
  const body = fm ? src.slice(fm[0].length) : src;
  const present = new Set([...head.matchAll(/^([A-Za-z_][\w-]*)\s*:/gm)].map((m) => m[1]));
  const added = Object.entries(defaults)
    .filter(([key]) => !present.has(key))
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `---\n${[head, ...added].filter(Boolean).join('\n')}\n---\n${body}`;
}

// French typography on text between tags: narrow no-break space before
// ; ! ? and inside « », no-break space before a colon that ends a word.
// Existing spaces there are replaced, so sources of uneven quality come out
// alike. A ? inside a URL (followed by a letter) is left alone.
// EB Garamond lacks U+202F, so the narrow no-break space is its own thin
// space (U+2009) held by a word joiner (U+2060); no line break either side.
const SP = '[ \\u00A0\\u202F\\u2009\\u2060]';
const THIN = '\u2009\u2060';
const NOT_ENTITY = '(?<!&[#\\w]*)'; // the ; of &amp; is not punctuation
const RX_TIGHT = new RegExp(`${NOT_ENTITY}([\\p{L}\\p{N}»)\\]’…])${SP}*([;!?])(?![\\p{L}\\p{N}/=&])`, 'gu');
const RX_COLON = new RegExp(`${NOT_ENTITY}([\\p{L}\\p{N}»)\\]’…])${SP}*:(?=\\s|$)`, 'gu');
// Same, when the punctuation opens a text run right after a tag
// (`</incipit> ;`): the space is the run's first character.
const RX_TIGHT_LEAD = new RegExp(`^${SP}+([;!?])(?=\\s|$)`, 'u');
const RX_COLON_LEAD = new RegExp(`^${SP}+:(?=\\s|$)`, 'u');
const RX_GUILL_OPEN = new RegExp(`«${SP}*`, 'g');
const RX_GUILL_CLOSE = new RegExp(`${SP}*»`, 'g');

function frenchText(text) {
  return text
    .replace(/&nbsp;/g, '\u00A0')
    .replace(RX_TIGHT, `$1${THIN}$2`)
    .replace(RX_COLON, '$1\u00A0:')
    .replace(RX_TIGHT_LEAD, `${THIN}$1`)
    .replace(RX_COLON_LEAD, '\u00A0:')
    .replace(RX_GUILL_OPEN, `«${THIN}`)
    .replace(RX_GUILL_CLOSE, `${THIN}»`);
}

// Woodcut initials (EB Garamond Initials) have A-Z only and, like the old
// woodcuts, no accents: Ô is drawn as O. The real letter stays in the page,
// invisible, for copying, search and screen readers; fr.css draws the two layers.
function frenchInitials(html) {
  return html.replace(/<versal>([^<]+)<\/versal>/g, (whole, letter) => {
    const base = letter.normalize('NFD').replace(/\p{M}/gu, '');
    return /^[A-Z]$/.test(base) ? `<versal data-initial="${base}"><span>${letter}</span></versal>` : whole;
  });
}

// Ordinals as French print sets them: 2e, 1er, 1re with the letters raised
// (fr.css: EB Garamond superior letters). Not in <title>, which takes no markup.
// Roman numerals too (Pierre Ier, XIIIe siècle), but only I, V, X and only
// -e/-er/-re: L, C and -ers would catch words (Le, Ce, Vers).
const RX_ORDINAL = /(?<![\p{L}\p{N}])(\p{N}+(?=e|er|re|es|ers|res)|[IVX]+(?=(?:e|er|re)(?![\p{L}\p{N}])))(e|er|re|es|ers|res)(?![\p{L}\p{N}])/gu;
// No-break space after an ordinal (`6e semaine`, `6<sup>e</sup> semaine`).
// Run on the whole page: the </sup> would split the text run.
const RX_ORDINAL_SPACE = /(?<![\p{L}\p{N}])(\p{N}+(?:<sup>(?:e|er|re|es|ers|res)<\/sup>|(?:e|er|re|es|ers|res)(?![\p{L}\p{N}]))|[IVX]+(?:e|er|re)(?![\p{L}\p{N}])) +(?=\p{L})/gu;

function frenchOrdinals(text) {
  return text.replace(RX_ORDINAL, '$1<span class="ordinal">$2</span>');
}

// No-break space between a term and its number (`ton 8`, `Ode 3`, `t. 4`),
// the French side of the Slavonic list in lib/cu_liturgical.js. Words take
// either case of their first letter, and a red initial (`<red>E</red>othinon 5`),
// so this runs on the whole page too. Abbreviations match as written.
// The number may sit inside a link (`péricope <a href="…">292</a>`).
const NUM_TERMS = [
  'antienne', 'antiennes', 'cathisme', 'cathismes', 'chapitre', 'chapitres',
  'eothinon', 'éothinon', 'exapostilaire', 'exapostilaires', 'heure', 'ikos',
  'kondakion', 'mode', 'modes', 'ode', 'odes', 'page', 'pages', 'partie',
  'péricope', 'péricopes', 'prière', 'prières', 'psaume', 'psaumes',
  'stiche', 'stiches', 'stichère', 'stichères', 'tome', 'ton', 'tons',
  'verset', 'versets',
  'p.', 't.', 'T.',
];
const termAlternatives = (term) => {
  const rest = term.slice(1).replace(/\./g, '\\.');
  if (term.length <= 2) return [`${term[0]}${rest}`];
  const first = `[${term[0]}${term[0].toUpperCase()}]`;
  return [`${first}${rest}`, `<red>${first}</red>${rest}`];
};
const RX_TERM_NUM = new RegExp(`(?<![\\p{L}\\p{N}])(${NUM_TERMS.flatMap(termAlternatives).join('|')}) +(?=(?:<a\\b[^>]*>)?\\p{N})`, 'gu');

// Bible references (`Lc, 1, 46–55`, `1 Rois 2, 1–10`, `Ps 50`): no break
// inside the reference. Book abbreviations as in the French Bibles (BJ, TOB).
const BIBLE_BOOKS = [
  'Gn', 'Ex', 'Lv', 'Nb', 'Dt', 'Jos', 'Jg', 'Rt', 'S', 'R', 'Rois', 'Ch', 'Esd',
  'Ne', 'Tb', 'Jdt', 'Est', 'M', 'Jb', 'Ps', 'Pr', 'Qo', 'Ct', 'Sg', 'Si', 'Is',
  'Jr', 'Lm', 'Ba', 'Ez', 'Dn', 'Os', 'Jl', 'Am', 'Ab', 'Jon', 'Mi', 'Na', 'Ha',
  'So', 'Ag', 'Za', 'Ml', 'Mt', 'Mc', 'Lc', 'Jn', 'Ac', 'Rm', 'Co', 'Ga', 'Ep',
  'Ph', 'Col', 'Th', 'Tm', 'Tt', 'Phm', 'He', 'Jc', 'P', 'Jude', 'Ap',
];
const RX_BIBLE_REF = new RegExp(`(?<![\\p{L}\\p{N}])(?:([1-4]) )?(${BIBLE_BOOKS.join('|')})(,?) (\\p{N}+)(?:(,) (?=\\p{N}))?`, 'gu');

function frenchNumberSpaces(html) {
  return html
    .replace(RX_ORDINAL_SPACE, '$1\u00A0')
    .replace(RX_TERM_NUM, '$1\u00A0')
    .replace(RX_BIBLE_REF, (all, n, book, comma, chapter, comma2) =>
      `${n ? `${n}\u00A0` : ''}${book}${comma}\u00A0${chapter}${comma2 ? ',\u00A0' : ''}`);
}

function frenchTypography(html) {
  // Tags, comments, <script> and <style> pass through untouched.
  return frenchNumberSpaces(frenchInitials(html))
    .split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]*>)/)
    .map((part, i, parts) => {
      if (i % 2) return part;
      const text = frenchText(part);
      return /^<title\b/.test(parts[i - 1] || '') ? text : frenchOrdinals(text);
    })
    .join('');
}

// Links to other pages open in a new tab, as the Slavonic books write them by
// hand. Index pages are tables of contents and stay in the same tab.
function newTabLinks(src) {
  return src.replace(/<a href="([^"#][^"]*)"(?![^>]*\btarget=)/g, '<a href="$1" target="_blank"');
}

// Daily readings on the French homepage. The Slavonic zachalo of the day
// (lectionary.json) is the Guillaume péricope of the same number, so the
// readings of the movable cycle are indexed by number and written to
// /assets/data/fr-readings.json for fr-date.js.
//   key: 'A:229' (Apôtre) or 'Lc:26' (Évangéliaire, by evangelist)
//   value: [{ u: url#anchor, l: 'Ep, pér. 229a', s: '5:8', w: week, d: weekday }]
// l: the book, then the number as Guillaume prints it, letter kept (his
// letters split a zachalo into its Greek parts); s: where the reading
// starts, chapter:verse, from the rubric.
// w/d use the week numbering of lectionary.json (Pascha week -7, Pentecost
// 0, Luke's week 1 = 18); they pick the right day when a number recurs.
// Lent and Holy Week carry none (their numbers are unique there).
const READING_FILES = {
  'service/apostle/acts.md': -8,
  'service/apostle/cycle1.md': 0,
  'service/apostle/cycle2.md': 0,
  'service/apostle/cycle3.md': 0,
  'service/apostle/cycle4.md': 0,
  'service/apostle/cycle5.md': 0,
  'service/gospel/john.md': -8,
  'service/gospel/matthew.md': 0,
  'service/gospel/luke.md': 17,
  'service/gospel/mark.md': null,
  'service/gospel/holy-week.md': null,
  // Last, so the cycle files win: Holy Saturday, and Bright Tuesday, which
  // john.md points to Eothinon 5.
  'service/gospel/friday-saturday.md': null,
  'service/gospel/eothina.md': null,
};
// Book abbreviations of the Bible de Jérusalem, the translation Guillaume uses.
const READING_BOOKS = [
  [/selon saint Luc/, 'Lc'], [/selon saint Matthieu/, 'Mt'],
  [/selon saint Marc/, 'Mc'], [/selon saint Jean/, 'Jn'],
  [/Actes des Apôtres/, 'Ac'], [/aux Romains/, 'Rm'], [/aux Corinthiens/, 'Co'],
  [/aux Galates/, 'Ga'], [/aux Éphésiens/, 'Ep'], [/aux Philippiens/, 'Ph'],
  [/aux Colossiens/, 'Col'], [/aux Thessaloniciens/, 'Th'], [/à Timothée/, 'Tm'],
  [/à Tite/, 'Tt'], [/à Philémon/, 'Phm'], [/aux Hébreux/, 'He'],
  [/de Jacques/, 'Jc'], [/de Pierre/, 'P'], [/catholique de Jean/, 'Jn'],
  [/de Jude/, 'Jude'],
];
const NTH = { première: 1, seconde: 2, deuxième: 2, troisième: 3 };
const SINGLE = new Set(['Ga']); // "première épître … aux Galates" in print
const WEEKDAY = { dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6 };
// Offices other than the Liturgy: kept, but a Liturgy reading wins.
const NOT_LITURGY = /orthros|vepres|prime|tierce|sexte|none|lavement/;

function readingDay(id, offset) {
  if (offset === null) return {};
  let m = id.match(/^s(\d+)-([a-z]+)/);
  if (m && m[2] in WEEKDAY) return { w: +m[1] + offset, d: WEEKDAY[m[2]] };
  m = id.match(/^dimanche-(\d+)/);
  if (m) return { w: +m[1] + offset, d: 0 };
  m = id.match(/^tyrophagie-([a-z]+)/);
  if (m) return { w: 36, d: WEEKDAY[m[1]] };
  m = id.match(/^apokreo-([a-z]+)/);
  if (m) return { w: 35, d: WEEKDAY[m[1]] };
  return {};
}

function buildReadingsIndex() {
  const index = {};
  const warn = [];
  for (const [rel, offset] of Object.entries(READING_FILES)) {
    const file = path.join(FR_ROOT, rel);
    if (!fs.existsSync(file)) continue;
    const url = '/fr/' + rel.replace(/\.md$/, '/');
    let lastId = null;
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const ids = [...line.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
      if (ids.length) lastId = ids[ids.length - 1];
      const m = line.match(/<rubric>([^<]*?)\(([^)]*)\),? péricope (\d+)([a-z]?)/);
      if (!m || !ids.length) continue;
      const book = READING_BOOKS.find(([rx]) => rx.test(m[1]));
      if (!book) { warn.push(`${rel}: no book in "${m[1]}"`); continue; }
      const nth = SINGLE.has(book[1]) ? null : m[1].match(/(première|seconde|deuxième|troisième) épître/);
      const abbr = (nth ? NTH[nth[1]] + '\u00A0' : '') + book[1];
      const v = m[2].match(/^(\d+)(?:,\s*(\d+))?/);
      const start = v ? (v[2] ? v[1] + ':' + v[2] : '1:' + v[1]) : null;
      const key = (/Évangile/.test(m[1]) ? book[1] : 'A') + ':' + m[3];
      const entry = { u: url + '#' + lastId, l: abbr + ', pér.\u00A0' + m[3] + m[4], s: start, ...readingDay(lastId, offset) };
      if (NOT_LITURGY.test(lastId)) entry.o = 1;
      (index[key] = index[key] || []).push(entry);
    }
  }
  for (const w of warn) console.warn(`[french] readings: ${w}`);
  return index;
}

module.exports = function register(eleventyConfig) {
  for (const rel of listMarkdown(FR_ROOT)) {
    let src = fs.readFileSync(path.join(FR_ROOT, rel), 'utf8');
    if (path.basename(rel) !== 'index.md') src = newTabLinks(src);
    eleventyConfig.addTemplate(path.posix.join('fr', rel.split(path.sep).join('/')), withDefaults(src, folderDefaults(rel)));
  }

  // New or edited French files re-run this module (virtual templates are
  // registered at config time).
  eleventyConfig.addWatchTarget('./src/fr/**', { resetConfig: true });

  // Build checks, once per build.
  eleventyConfig.addCollection('frenchPages', function (collectionApi) {
    const fr = collectionApi.getAll().filter((p) => p.data.lang === 'fr');
    for (const page of fr) {
      const where = `[french] ${page.inputPath.replace('src/content/fr/', 'src/fr/')}:`;
      const nav = page.data.navigation;
      if (nav?.key && !nav.key.startsWith('fr')) console.warn(`${where} navigation.key "${nav.key}" must start with "fr"`);
      if (nav?.parent && !nav.parent.startsWith('fr') && nav.key !== 'fr') console.warn(`${where} navigation.parent "${nav.parent}" must start with "fr"`);
      if (!page.data.source && !page.inputPath.endsWith('index.md')) console.warn(`${where} no source`);    }
    return fr;
  });

  eleventyConfig.addTransform('frenchTypography', function (content, outputPath) {
    const french = outputPath?.endsWith('.html') && this.page.url?.startsWith('/fr/');
    return french ? frenchTypography(content) : content;
  });

  // The headpiece of the Slavonic homepage leads to the French shelf, and the
  // French headpiece back. The ornament div becomes the link itself, so the
  // .ornament + h1 spacing and ornament-rotation.js (innerHTML swap) still work.
  const homeLinks = {
    '/': 'href="/fr/" hreflang="fr" aria-label="Français"',
    '/fr/': 'href="/" hreflang="cu" lang="cu" aria-label="Книгополо́жница"',
  };
  eleventyConfig.addTransform('frenchHomeLink', function (content, outputPath) {
    const link = homeLinks[this.page.url];
    if (!outputPath?.endsWith('.html') || !link) return content;
    return content.replace(/<div (class="ornament[^"]*"[^>]*)>([\s\S]*?)<\/div>/, `<a ${link} $1>$2</a>`);
  });

  // The péricope index for the homepage readings line, written once per build.
  eleventyConfig.on('eleventy.after', ({ directories, dir }) => {
    const out = path.join((directories || dir).output, 'assets/data/fr-readings.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(buildReadingsIndex()));
  });

  // Today's date under the French homepage title, in both calendars, and the
  // day's readings (fr-date.js, on the calendar code of julian-date.js).
  eleventyConfig.addTransform('frenchHomeDate', function (content, outputPath) {
    if (!outputPath?.endsWith('.html') || this.page.url !== '/fr/') return content;
    return content
      .replace(/<\/h1>/, '</h1>\n<div class="fr-date" id="fr-day"></div>\n<div class="fr-date" id="fr-old"></div>\n<div class="fr-date" id="fr-new"></div>\n<div class="fr-date" id="fr-readings"></div>')
      .replace(/<\/body>/, '<script src="/assets/js/julian-date.js"></script>\n<script src="/assets/js/fr-date.js"></script>\n</body>');
  });
};

// For tests (Node harness).
module.exports.buildReadingsIndex = buildReadingsIndex;
