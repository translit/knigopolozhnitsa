'use strict';

// Office headings. In the service books the print has no office titles: an
// office starts with a rubric (Въ сꙋббѡ́тꙋ на вели́цѣй вече́рни, по
// предначина́тельномъ ѱалмѣ̀…). The source keeps that rubric whole and marks
// the office fold with a key:
//
//   {fold-office:great-vespers} … {/fold}
//   {fold-office-open:matins} … {/fold}
//
// This transform turns the marker into an ordinary fold-h2 whose title is
// the label from office_headings.json, first letter capitalized. A marker
// holding anything other than a key is a hand-written label for a special
// case and is used as written: {fold-office:По заамвѡ́нной мл҃твѣ} in lententriodion/17.
// The headings are editorial: absent from print.
//
// Runs before foldSections. Remove: delete this file and
// office_headings.json, its two lines in .eleventy.js, and turn the markers
// back into {fold-h2:…} in the source.

const fs = require('fs');
const path = require('path');

const KEY = /^[a-z][a-z-]*$/;

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

module.exports = function registerOfficeHeadings(eleventyConfig) {
  eleventyConfig.addTransform('officeHeadings', function (content, outputPath) {
    if (!outputPath || !outputPath.endsWith('.html') || !content.includes('{fold-office')) return content;
    // Read, not require(): the dev server would keep a cached copy across reloads.
    const labels = JSON.parse(fs.readFileSync(path.join(__dirname, 'office_headings.json'), 'utf8'));
    return content.replace(/\{fold-office(-open)?:([^}]+)\}/g, (_m, open, arg) => {
      const a = arg.trim();
      let label = a;
      if (KEY.test(a)) {
        if (labels[a]) label = capitalize(labels[a]);
        else console.warn(`[office-headings] unknown key "${a}" in ${outputPath}`);
      }
      return `{fold-h2${open || ''}:${label}}`;
    });
  });
};
