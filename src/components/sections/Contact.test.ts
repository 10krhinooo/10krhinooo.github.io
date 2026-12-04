import { describe, expect, it } from 'vitest';
import { validate } from './Contact';

describe('validate', () => {
  it('accepts a complete message', () => {
    expect(
      validate({ name: 'Ada', email: 'ada@example.com', message: 'Hello, I have a role for you.' })
    ).toEqual({});
  });

  it('flags every missing or malformed field', () => {
    expect(Object.keys(validate({ name: ' ', email: 'nope', message: 'hi' })).sort()).toEqual([
      'email',
      'message',
      'name',
    ]);
  });
});
