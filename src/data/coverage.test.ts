import { availabilityLabel, isCovered } from './coverage';
import { DEMO_HOME_ZIP, DEMO_ZIPS } from './demo';

describe('availability badge', () => {
  it('reads the demo ZIP coverage data', () => {
    expect(DEMO_HOME_ZIP in DEMO_ZIPS).toBe(true);
    expect(availabilityLabel()).toBe('Available in 78704 · demo');
  });
  it('is honest about ZIPs outside the demo list', () => {
    expect(isCovered('00000')).toBe(false);
    expect(availabilityLabel('00000')).toBe('Not available in 00000 yet · demo');
  });
});
