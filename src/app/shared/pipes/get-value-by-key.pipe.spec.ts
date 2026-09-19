import { GetValueByKeyPipe } from './get-value-by-key.pipe';

describe('GetValueByKeyPipe', () => {
  let pipe: GetValueByKeyPipe;

  const mockItems = [
    { id: 1, name: 'Alice', role: 'Admin' },
    { id: 2, name: 'Bob', role: 'Editor' },
    { id: 3, name: 'Charlie', role: 'Viewer' }
  ];

  beforeEach(() => {
    pipe = new GetValueByKeyPipe();
  });

  it('should create an instance', () => {
    expect(pipe).toBeTruthy();
  });

  it('should return the requested property value for matching item id', () => {
    expect(pipe.transform(mockItems, 1, 'name')).toBe('Alice');
    expect(pipe.transform(mockItems, 2, 'role')).toBe('Editor');
    expect(pipe.transform(mockItems, 3, 'name')).toBe('Charlie');
  });

  it('should return undefined when item id is not found', () => {
    expect(pipe.transform(mockItems, 999, 'name')).toBeUndefined();
  });

  it('should return undefined when property does not exist on matching item', () => {
    expect(pipe.transform(mockItems, 1, 'nonExistentProp')).toBeUndefined();
  });
});
