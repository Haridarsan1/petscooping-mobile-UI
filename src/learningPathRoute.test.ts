import { guardRedirect } from './data/permissions';
import { accountById } from './data/accounts';
import { routeKey } from './data/presenterNotes';
/* eslint-disable @typescript-eslint/no-require-imports */
const fs: any = require('fs');
const path: any = require('path');
const read = (p: string) => fs.readFileSync(path.resolve(p), 'utf8');

describe('the full learning path is its own route, /pets/[id]/lessons', () => {
  const route = read('app/pets/[id]/lessons.tsx');
  const screen = read('src/components/care/LearningPathScreen.tsx');

  it('the route renders the learning path for the pet in the URL', () => {
    expect(route).toContain('useLocalSearchParams');
    expect(route).toMatch(/<LearningPathScreen petId=\{String\(id\)\}/);
    expect(screen).toContain('export function LearningPathScreen');
    expect(screen).toMatch(/<LearningPath[\s\n]/);
    expect(screen).toContain('api.getCarePaths()');
  });
  it('Back returns to Pets', () => {
    expect(screen).toMatch(/<BackButton label="Back to Pets" fallback="\/pets"/);
  });
  it('Pets and Home point at the route, never at /care?full=1 or a hidden tab', () => {
    expect(read('app/(tabs)/pets.tsx')).toContain('/pets/${pet.id}/lessons');
    expect(read('src/data/useTodayPath.ts')).toContain('/pets/${pet.id}/lessons');
    for (const f of ['app/(tabs)/pets.tsx', 'src/data/useTodayPath.ts', 'app/(tabs)/care.tsx', 'src/components/care/LearningPathScreen.tsx']) {
      expect(read(f)).not.toContain('full=1');
    }
    expect(read('app/(tabs)/care.tsx')).toContain('<Redirect href="/pets" />');
  });
  it('a customer may open it; a Pro or admin account is sent to their own home', () => {
    expect(guardRedirect(accountById('maya')!, '/pets/bella/lessons')).toBeNull();
    expect(guardRedirect(accountById('pro-a07')!, '/pets/bella/lessons')).toBe(accountById('pro-a07')!.home);
  });
  it('the presenter panel names the screen', () => {
    expect(routeKey('/pets/bella/lessons')).toBe('/pets/[id]/lessons');
  });
});
