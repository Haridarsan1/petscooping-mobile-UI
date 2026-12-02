/* eslint-disable @typescript-eslint/no-require-imports */
// Node's fs/path via require: the project does not install @types/node, and jest runs from the repo root.
const fs: any = require('fs');
const path: any = require('path');

/**
 * User-facing copy is American English: license, practice (verb), color, center, favorite, organization, analyze,
 * behavior, program. Code identifiers that merely contain a word (licenceOf) are not matched: a match needs a
 * word boundary on both sides, so only text, comments and string values are checked.
 */
const BRITISH = [
  'licen[cs]es?(?<![\\w])', 'licence', 'licences', 'practis(?:e|es|ed|ing)', 'colou?r(?:s|ed|ing|ful)?', 'centre[sd]?', 'favourites?', 'organis(?:e|ed|es|ing|ation|ations)',
  'analys(?:e|ed|es|ing)', 'behaviou?r(?:s|al)?', 'programmes?', 'diarrhoea', 'sanitisers?', 'labelled', 'labelling', 'autumn', 'cosy', 'catalogue', 'grey',
];
// "grey" and plain "color" are fine as code (tone keys, theme colors): only the British variants below are flagged.
const FLAG = /(?<![A-Za-z_\-'./])(licence|licences|practise|practised|practises|practising|colour|colours|coloured|colouring|colourful|centre|centres|centred|favourite|favourites|organise|organised|organising|organisation|organisations|analyse|analysed|analyses|analysing|behaviour|behaviours|behavioural|programme|programmes|diarrhoea|sanitiser|sanitisers|labelled|labelling|autumn|cosy|catalogue)(?![A-Za-z_])/i;

function walk(dir: string): string[] {
  return (fs.readdirSync(dir, { withFileTypes: true }) as any[]).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [p] : [];
  });
}

describe('American English', () => {
  it('has no British spellings in app/ or src/', () => {
    const hits: string[] = [];
    for (const f of [...walk(path.resolve('app')), ...walk(path.resolve('src'))]) {
      (fs.readFileSync(f, 'utf8') as string).split('\n').forEach((line, i) => {
        const m = line.match(FLAG);
        if (m) hits.push(`${path.relative(process.cwd(), f)}:${i + 1} ${m[0]}`);
      });
    }
    expect(hits).toEqual([]);
  });
  it('the checker itself catches the common ones', () => {
    for (const w of ['licence', 'practise', 'colour', 'centre', 'favourite', 'organisation', 'analyse', 'behaviour', 'programme']) expect(FLAG.test(`a ${w} here`)).toBe(true);
    for (const w of ['license', 'practice', 'color', 'center', 'favorite', 'organization', 'analyze', 'behavior', 'program', 'licenceOf', 'LICENCE_NOTE']) expect(FLAG.test(w)).toBe(false);
  });
});
void BRITISH;
