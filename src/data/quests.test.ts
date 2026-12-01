import { QUESTS, allQuestsDone, petLevel, questEvent, questsDoneCount, questsForDay, resetQuests, todaysQuests } from './quests';

describe('daily quests', () => {
  beforeEach(resetQuests);
  it('offers three quests a day and alternates by day', () => {
    expect(questsForDay(27)).toHaveLength(3);
    expect(questsForDay(27).map((q) => q.id)).not.toEqual(questsForDay(28).map((q) => q.id));
  });
  it('progress caps at the goal and all-done needs every quest', () => {
    expect(allQuestsDone()).toBe(false);
    questEvent('play', 15);
    questEvent('play', 15);
    expect(questsDoneCount()).toBe(1);
    for (const q of todaysQuests()) questEvent(q.id, QUESTS[q.id].goal);
    expect(allQuestsDone()).toBe(true);
  });
});

describe('pet level', () => {
  it('goes up one level for every two stamps', () => {
    expect(petLevel(0).level).toBe(1);
    expect(petLevel(4)).toMatchObject({ level: 3, name: 'Explorer' });
    expect(petLevel(5).next).toBe(1);
  });
});
