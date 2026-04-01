import { describe, it, expect } from 'vitest';
import { WiperConfigSchema, RateLimitConfigSchema, FilterOptionsSchema } from '../types/config.js';

describe('WiperConfigSchema', () => {
  it('parses minimal config with just token', () => {
    const result = WiperConfigSchema.parse({ token: 'my-token' });
    expect(result.token).toBe('my-token');
    expect(result.rateLimit.baseDelay).toBe(1000);
    expect(result.rateLimit.maxDeletesPerMinute).toBe(30);
    expect(result.archive.enabled).toBe(true);
    expect(result.resume.enabled).toBe(true);
  });

  it('rejects empty token', () => {
    expect(() => WiperConfigSchema.parse({ token: '' })).toThrow();
  });

  it('applies defaults for nested objects', () => {
    const result = WiperConfigSchema.parse({ token: 'tok' });
    expect(result.filters).toEqual({});
    expect(result.rateLimit.jitterMin).toBe(200);
    expect(result.rateLimit.jitterMax).toBe(800);
    expect(result.archive.directory).toBe('~/.wipecord/archives');
  });

  it('allows partial rateLimit override', () => {
    const result = WiperConfigSchema.parse({
      token: 'tok',
      rateLimit: { baseDelay: 2000 },
    });
    expect(result.rateLimit.baseDelay).toBe(2000);
    expect(result.rateLimit.jitterMin).toBe(200); // Default
  });
});

describe('RateLimitConfigSchema', () => {
  it('clamps baseDelay to minimum 1000', () => {
    expect(() => RateLimitConfigSchema.parse({ baseDelay: 500 })).toThrow();
  });

  it('clamps baseDelay to maximum 10000', () => {
    expect(() => RateLimitConfigSchema.parse({ baseDelay: 20000 })).toThrow();
  });

  it('clamps maxDeletesPerMinute to maximum 30', () => {
    expect(() => RateLimitConfigSchema.parse({ maxDeletesPerMinute: 60 })).toThrow();
  });

  it('accepts all defaults', () => {
    const result = RateLimitConfigSchema.parse({});
    expect(result.baseDelay).toBe(1000);
    expect(result.burstLimit).toBe(5);
    expect(result.burstPause).toBe(3000);
    expect(result.channelCooldown).toBe(2000);
  });
});

describe('FilterOptionsSchema', () => {
  it('parses empty object', () => {
    const result = FilterOptionsSchema.parse({});
    expect(result).toEqual({});
  });

  it('parses date strings', () => {
    const result = FilterOptionsSchema.parse({
      before: '2024-01-15',
      after: '2023-06-01',
    });
    expect(result.before).toBeInstanceOf(Date);
    expect(result.after).toBeInstanceOf(Date);
  });

  it('parses Date objects', () => {
    const result = FilterOptionsSchema.parse({
      before: new Date('2024-01-15'),
    });
    expect(result.before).toBeInstanceOf(Date);
  });

  it('accepts server array', () => {
    const result = FilterOptionsSchema.parse({ servers: ['Server A', 'Server B'] });
    expect(result.servers).toEqual(['Server A', 'Server B']);
  });

  it('accepts content filter', () => {
    const result = FilterOptionsSchema.parse({ contains: 'hello' });
    expect(result.contains).toBe('hello');
  });
});
