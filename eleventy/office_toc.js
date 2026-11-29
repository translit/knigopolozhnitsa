'use strict';

// Office mini-toc. In the service books, each office is a fold-h2 whose
// title is an office heading (Вели́каѧ вече́рнѧ, Ѹ҆́тренѧ…; see
// office_headings.js). Right after the title, inside the fold, a row of blue
// links to the office's main sections: the rubrics matching the patterns in
// office_toc.json that have a label, and the canon odes. Rows look like the
// other inline tocs (class book-toc): commas, a closing full stop.
// With PANEL on, a floating ≡ button opens a panel listing every office
// title of the page with its row (client side: src/assets/js/office-toc.js,
// toggle, current office). Removed 2026-11-26, restored for a trial
// 2026-11-28 with the inline rows off (INLINE): rows under the titles
// proved inconvenient in use.
// A section is listed only when text follows it (not a one-line cue such
// as Ѵ҆пакоѝ or Вхо́дъ): some paragraph that is not a rubric line comes
// before the next section rubric. A part that recurs (several groups of
// stichera) is listed each time (2026-11-28; before, only the first).
// Sections marked "always" in the json (the Matins Gospel) are
// listed even when the book gives only a one-line reference; "beforeCanon"
// ones only before the first ode and the Praises; "inCanon" ones only after
// the first ode.
// Runs after headingIds, so ode headings already carry ids.
//
// Remove: delete this file, office_toc.json, office-toc.js, its two lines
// in .eleventy.js, the office-toc rules in style.css.

const crypto = require('crypto');
// Read, not require(): the dev server would keep a cached copy across reloads.
const config = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'office_toc.json'), 'utf8'));

// Books with office headings (office_headings.js). The Horologion was
// dropped (2026-11-26); the Liturgies (hieratikon) are not done.
const PAGES = /^\/service\/(menaion|octoechos|lententriodion|pentecostarion)/;
// One link makes a row (2026-11-28): in the panel a row stands under its
// office title, so a single jump is a normal entry. Inline, rows needed
// 3 links (Vespers 2) and a short row only parts starting their rubric.
// The same part twice with no other link or ode between (the сѣда́льны or
// конда́ки of two saints, each paremia reading) is listed once, unless
// marked "repeat" in the json (groups of stichera, each worth a jump).
// Where the rows go: the floating ≡ panel (PANEL), right after each office
// title inside its fold (INLINE), or both. Trial 2026-11-28: panel only.
const PANEL = true;
const INLINE = false;

// Plain letters, no marks: the patterns are written against this.
const plain = (html) => html
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .normalize('NFD')
  .replace(/[̀-ͯ҃-҉꙯-ꙿⷠ-ⷿ]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

// Blocks: a paragraph (never past the next <p>, heading or fold: fold ends
// leave unclosed <p>), an h2, or the title of a fold inside the office
// (the Сѷнаѯа́рь is such a fold).
const BLOCKS = () => /<p>((?:(?!<p>|<h2\b|<details\b)[\s\S])*?)<\/p>|<h2 id="([^"]+)">([\s\S]*?)<\/h2>|<details id="([^"]+)"[^>]*><summary><span class="triangle">▶<\/span><span class="summary-[a-z]+">([\s\S]*?)<\/span><\/summary>/g;

// A pattern written with ^ matches at the start of the rubric or of any
// sentence in it (Є҆ктенїа̀ ма́лаѧ… Та́же ѱалмы̀ ѻ҆бы̑чныѧ. На стїхо́внѣ…),
// after an optional И / Та́же / Посе́мъ. Case-insensitive: after Та́же the
// name is in lower case (Та́же є҆ѵⷢ҇лїе).
const LEAD = '(?:^|[.:;] )(?:(?:И|Таже|Посемъ),? )?';
// The first rubric of an office opens with the print's title phrase
// (Въ пѧто́къ на ѹ҆́трени, по а҃‐мъ стїхосло́вїи…): there a comma also ends it.
// The Menaion often has no comma at all (На ѹ҆́трени по а҃‐й каѳі́смѣ…).
const LEAD_FIRST = '(?:(?:^|[.:;] )(?:(?:И|Таже|Посемъ),? )?|, |^На ѹтрени )';
const sections = config.sections.map((s) => ({
  ...s,
  re: new RegExp(s.pattern.startsWith('^') ? LEAD + s.pattern.slice(1) : s.pattern, 'iu'),
  reFirst: new RegExp(s.pattern.startsWith('^') ? LEAD_FIRST + s.pattern.slice(1) : s.pattern, 'iu'),
}));

function officeKind(title) {
  const t = plain(title).toLowerCase(); // office headings start with a capital (Ѹ҆́тренѧ)
  // Compline (great and small) and the Midnight Office: their canon odes and
  // the COM sections of office_toc.json. Before "вечер" below, which
  // повечерїе also contains. Small Compline and the Midnight Office had no
  // row until 2026-11-28; with the rows in the panel they help find one's
  // place again. No pattern for Тропари: in these offices it is a one-line
  // cue, and the word matched canon instructions (тропари́ же на ѕ҃).
  if (/полꙋнощ|повечер/.test(t)) return 'COM';
  if (/ѹтр/.test(t)) return 'MAT'; // ѹ҆́трени, and ѹ҆́тра in the Octoechos
  if (/вечер|воззвах/.test(t)) return 'VES';
  if (/літꙋрг/.test(t)) return 'LIT';
  return null;
}

// Body of a <details> starting at `from`, up to its own </details>.
function detailsEnd(html, from) {
  const re = /<details\b|<\/details>/g;
  re.lastIndex = from;
  let depth = 1;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0] === '</details>' ? -1 : 1;
    if (depth === 0) return m.index;
  }
  return -1;
}

// A label copied from the rubric (sections marked "labelFromRubric": the
// stichera groups): from стїхи̑ры up to the first comma, full stop or
// гла́съ, without the И҆́ны before it and a count (на ѕ҃, г҃) after it; a comma
// right after стїхи̑ры is skipped. И҆́ны стїхи̑ры а҆нато́лїевы, гла́съ то́йже.
// → Стїхи̑ры а҆нато́лїевы. Copied, never composed (2026-11-28).
// The copied label then goes through stihiryLabels in the json, which
// merges variants into one printed form: spellings (бл҃года́рствєнныѧ),
// saints' names (Стїхи̑ры прпⷣбномꙋ зѡсі́мѣ → Стїхи̑ры прпⷣбнагѡ), the day's
// feast (→ Стїхи̑ры пра́здника). Two groups of one office merged into the
// same label keep their copied labels (two saints on one day).
function rubricLabel(html) {
  const text = html.replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ');
  const m = text.match(/[Сс](тїхи[\u0300-\u036f]?р[аыꙋ][\u0300-\u036f]?),? ?(.*)/u);
  if (!m) return null;
  const rest = m[2].split(/[,.:;]|[Гг]ла́съ/)[0].trim()
    .replace(/(?:^|\s+)(?:на\s+)?[а-ѳѕєѯѱѡꙋ]҃$/u, '') // a count: на д҃, г҃
    .replace(/(?:^|\s+)пое́мъ$/u, '') // стїхи̑ры пое́мъ на д҃
    .trim();
  return ('С' + m[1] + (rest ? ' ' + rest : '')).normalize('NFC');
}

function buildToc(body, kind, usedIds) {
  const blocks = [...body.matchAll(BLOCKS())];
  const found = []; // { block index, section }
  const first = blocks.findIndex((b) => b[1] || b[4]);
  blocks.forEach((b, i) => {
    // Fold titles match only the sections marked "fold", rubrics the others.
    const isFold = Boolean(b[4]);
    const rubric = b[1] && b[1].match(/^\s*<rubric>([\s\S]*?)<\/rubric>\s*$/);
    if (!rubric && !isFold) return;
    const text = plain(isFold ? b[5] : rubric[1]);
    const re = (x) => (i === first ? x.reFirst : x.re);
    // "Бг҃ъ гдⷭ҇ь", not listed itself, gives way to a listed part in the same
    // rubric (the first сѣда́ленъ).
    const hits = kind ? sections.filter((x) => x.office === kind && !x.fold === !isFold && re(x).test(text)) : [];
    const s = (hits.length > 1 && hits[0].key === 'bog_gospod' && hits.find((x) => x.label)) || hits[0];
    if (s) found.push({ i, s });
  });

  const firstOde = blocks.findIndex((b) => b[2] && /^Пѣ́снь(?:&nbsp;|\s)/.test(b[3]));
  const praises = found.find((f) => f.s.key === 'hvalitny');
  const canonOrPraises = Math.min(firstOde < 0 ? Infinity : firstOde, praises ? praises.i : Infinity);

  const hasText = (from, to) => blocks.slice(from + 1, to).some((b) => {
    if (!b[1]) return false;
    const inner = b[1].trim();
    if (/^<rubric>[\s\S]*<\/rubric>$/.test(inner)) return false;
    return plain(inner.replace(/<(rubric|incipit|podoben)\b[\s\S]*?<\/\1>/g, '')).length > 0;
  });

  const odes = [];
  const seenOdes = new Set();
  blocks.forEach((b, i) => {
    if (!b[2]) return;
    const m = b[3].match(/^Пѣ́снь(?:&nbsp;|\s)+([^.,\s<&]+)/);
    if (!m || seenOdes.has(m[1])) return;
    seenOdes.add(m[1]);
    odes.push({ i, ode: true, href: b[2], num: m[1] });
  });

  const links = [];
  const targets = new Map(); // block index -> id to add
  found.forEach(({ i, s }, n) => {
    if (!s.label) return;
    const next = n + 1 < found.length ? found[n + 1].i : blocks.length;
    if (!s.always && !hasText(i, next)) return;
    if (s.inCanon && (firstOde < 0 || i < firstOde)) return; // the Сѣда́ленъ after ode 3, not after a kathisma
    if (s.beforeCanon && i > canonOrPraises) return; // the Matins Gospel, not the Liturgy one printed after Matins
    const prev = links[links.length - 1];
    if (prev && prev.key === s.key && !s.repeat && !odes.some((o) => o.i > prev.i && o.i < i)) return;
    let id = blocks[i][4]; // a fold already has its id
    if (!id) {
      id = 'o-' + crypto.createHash('sha1').update(blocks[i][1]).digest('hex').slice(0, 8);
      while (usedIds.has(id)) id += 'x';
      usedIds.add(id);
      targets.set(i, id);
    }
    const copied = s.labelFromRubric && blocks[i][1] && rubricLabel(blocks[i][1]);
    const label = copied ? (config.stihiryLabels[copied] || copied) : s.label;
    links.push({ i, key: s.key, href: id, num: label, copied, run: s.run });
  });
  // Only a merge that dropped words reverts (not Стїхи́ры → Стїхи̑ры).
  const clash = links.filter((l) => l.copied && plain(l.copied) !== plain(l.num) &&
    links.some((o) => o !== l && o.num === l.num && o.copied && o.copied !== l.copied));
  clash.forEach((l) => { l.num = l.copied; });
  links.forEach((l) => { l.html = `<a href="#${l.href}">${l.num}</a>`; });


  const count = links.length + odes.length;
  if (count === 0) return null;

  // Page order: sections between odes stand between their numbers.
  // Each run of ode numbers starts with the word (Пѣ́снь а҃, г҃, Сѣда́ленъ, Пѣ́снь д҃…).
  const items = links.concat(odes).sort((a, b) => a.i - b.i);
  // Sections with a "run" (the сѣда́льны after the psalter readings) are
  // numbered the same way: Сѣда́льны а҃, в҃.
  items.forEach((x, k) => {
    const prev = items[k - 1];
    if (x.run) {
      const word = prev && prev.run === x.run ? '' : `${x.run}&#160;`;
      x.html = `<a href="#${x.href}">${word}${x.num}</a>`;
      return;
    }
    if (!x.ode) return;
    const word = config.odes && !(prev && prev.ode) ? `${config.odes}&#160;` : '';
    x.html = `<a href="#${x.href}">${word}${x.num}</a>`;
  });
  return { links: `${items.map((x) => x.html).join(', ')}.`, targets };
}

module.exports = function registerOfficeToc(eleventyConfig) {
  eleventyConfig.addTransform('officeToc', function (content, outputPath) {
    if (!outputPath || !outputPath.endsWith('.html') || !PAGES.test(this.page.url)) return content;
    const usedIds = new Set([...content.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    const head = /<details id="([^"]+)"(?: open)?><summary><span class="triangle">▶<\/span><span class="summary-h2">([\s\S]*?)<\/span><\/summary>/g;
    const offices = [];
    let out = '';
    let pos = 0;
    let m;
    while ((m = head.exec(content))) {
      const start = m.index + m[0].length;
      const end = detailsEnd(content, start);
      if (end < 0) break;
      const body = content.slice(start, end);
      const kind = officeKind(m[2]);
      const toc = buildToc(body, kind, usedIds);
      offices.push({ id: m[1], title: m[2].replace(/<[^>]+>/g, '').trim(), row: toc ? `<div class="book-toc office-toc-row">${toc.links}</div>` : '' });
      out += content.slice(pos, start);
      if (toc && INLINE) out += `<div class="book-toc office-toc-inline">${toc.links}</div>`;
      if (toc) {
        let k = -1;
        out += body.replace(BLOCKS(), (b) => {
          k++;
          const id = toc.targets.get(k);
          return id ? `<p id="${id}">${b.slice(3)}` : b;
        });
      } else {
        out += body;
      }
      pos = end;
      head.lastIndex = end;
    }
    out += content.slice(pos);
    if (!PANEL || !offices.some((o) => o.row)) return out;
    const panel = '<nav class="office-toc-panel" id="office-toc-panel" hidden>' +
      offices.map((o) => `<div class="office-toc-office" data-office="${o.id}"><a class="office-toc-title" href="#${o.id}">${o.title}</a>${o.row}</div>`).join('') +
      '</nav>\n<script src="/assets/js/office-toc.js"></script>\n';
    return out.replace('</body>', `${panel}</body>`);
  });
};
