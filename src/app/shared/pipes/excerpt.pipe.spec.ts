import { ExcerptPipe } from './excerpt.pipe';

describe('ExcerptPipe', () => {
  let pipe: ExcerptPipe;

  beforeEach(() => {
    pipe = new ExcerptPipe();
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should return the original text when text length is within limit', () => {
    expect(pipe.transform('Hello', 5)).toBe('Hello');
    expect(pipe.transform('Hi', 5)).toBe('Hi');
    expect(pipe.transform('', 5)).toBe('');
  });

  it('should truncate text and append ellipsis when text exceeds limit', () => {
    expect(pipe.transform('Hello World', 5)).toBe('Hello...');
    expect(pipe.transform('Angular Material Design', 7)).toBe('Angular...');
  });

  it('should use default limit of 5 when limit argument is omitted', () => {
    expect(pipe.transform('Dashboard')).toBe('Dashb...');
    expect(pipe.transform('Test')).toBe('Test');
  });
});
