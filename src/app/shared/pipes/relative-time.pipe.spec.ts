import { RelativeTimePipe } from './relative-time.pipe';

describe('RelativeTimePipe', () => {
  let pipe: RelativeTimePipe;

  beforeEach(() => {
    pipe = new RelativeTimePipe();
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should format seconds ago correctly', () => {
    const now = new Date();
    const tenSecondsAgo = new Date(now.getTime() - 10 * 1000);
    expect(pipe.transform(tenSecondsAgo)).toContain('seconds ago');
  });

  it('should format minutes ago correctly', () => {
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    expect(pipe.transform(fiveMinutesAgo)).toBe('5 minutes ago');
  });

  it('should format hours ago correctly', () => {
    const now = new Date();
    const threeHoursAgo = new Date(now.getTime() - 3 * 3600 * 1000);
    expect(pipe.transform(threeHoursAgo)).toBe('3 hours ago');
  });

  it('should format days ago correctly', () => {
    const now = new Date();
    const fourDaysAgo = new Date(now.getTime() - 4 * 86400 * 1000);
    expect(pipe.transform(fourDaysAgo)).toBe('4 days ago');
  });

  it('should handle string date inputs', () => {
    const dateStr = new Date(Date.now() - 30 * 1000).toISOString();
    expect(pipe.transform(dateStr as any)).toContain('seconds ago');
  });
});
