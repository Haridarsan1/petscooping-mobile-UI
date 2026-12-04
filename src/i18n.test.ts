// @ts-nocheck (reads source files with Node; the app tsconfig has no node types)
import fs from 'fs';
import path from 'path';
import { ES, translate } from './data/i18n';

const root = path.resolve(__dirname, '..');
const FILES = ['app/(tabs)/index.tsx', 'app/services/index.tsx', 'app/(tabs)/account.tsx', 'app/(tabs)/visits.tsx', 'src/components/care/LearningPathScreen.tsx', 'src/components/PetSwitcher.tsx', 'src/components/home/NextVisitCard.tsx', 'src/components/home/DueToday.tsx', 'src/components/home/QuickLog.tsx', 'src/components/home/FirstWeek.tsx', 'app/profile.tsx', 'app/sign-in.tsx', 'src/components/ServiceCard.tsx', 'src/components/AccountSwitcher.tsx', 'src/components/SignOutSheet.tsx', 'src/components/SwitchTransition.tsx'];

describe('i18n', () => {
  it('falls back to English when there is no Spanish entry and fills placeholders', () => {
    expect(translate('es', 'No such string')).toBe('No such string');
    expect(translate('en', 'Hi {name}', { name: 'Maya' })).toBe('Hi Maya');
    expect(translate('es', 'Hi {name}', { name: 'Maya' })).toBe('Hola, Maya');
    expect(translate('es', 'Services')).toBe('Servicios');
  });
  it('has a Spanish entry for every t("...") string in Home, Services, Profile and sign-in', () => {
    const missing: string[] = [];
    for (const f of FILES) {
      const src = fs.readFileSync(path.join(root, f), 'utf8');
      for (const m of src.matchAll(/\b(?:t|tr)\(\s*'((?:[^'\\]|\\.)*)'/g)) {
        const key = m[1].replace(/\\'/g, "'");
        if (!(key in ES)) missing.push(`${f}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('keeps placeholders identical in both languages', () => {
    for (const [en, es] of Object.entries(ES)) {
      const a = (en.match(/\{\w+\}/g) ?? []).sort().join();
      const b = (es.match(/\{\w+\}/g) ?? []).sort().join();
      expect(`${en}: ${b}`).toBe(`${en}: ${a}`);
    }
  });
});
