import { describe, it, expect } from 'vitest';
import { snowflakeToTimestamp, timestampToSnowflake } from '../types/discord.js';

describe('snowflakeToTimestamp', () => {
  it('converts a known Discord snowflake to correct timestamp', () => {
    // Discord epoch: 1420070400000
    // Snowflake 175928847299117063 = created ~2016-04
    const date = snowflakeToTimestamp('175928847299117063');
    expect(date.getFullYear()).toBe(2016);
    expect(date.getMonth()).toBe(3); // April (0-indexed)
  });

  it('converts a recent snowflake correctly', () => {
    // Create a snowflake from a known timestamp
    const knownMs = 1700000000000; // Nov 14, 2023
    const snowflake = ((BigInt(knownMs) - 1420070400000n) << 22n).toString();
    const result = snowflakeToTimestamp(snowflake);
    expect(result.getTime()).toBe(knownMs);
  });

  it('handles small snowflake IDs', () => {
    const date = snowflakeToTimestamp('0');
    expect(date.getTime()).toBe(1420070400000); // Discord epoch
  });
});

describe('timestampToSnowflake', () => {
  it('converts a date to a snowflake ID', () => {
    const date = new Date('2024-01-15T00:00:00Z');
    const snowflake = timestampToSnowflake(date);
    expect(typeof snowflake).toBe('string');
    expect(BigInt(snowflake)).toBeGreaterThan(0n);
  });

  it('round-trips correctly', () => {
    const original = new Date('2024-06-01T12:00:00Z');
    const snowflake = timestampToSnowflake(original);
    const result = snowflakeToTimestamp(snowflake);
    expect(result.getTime()).toBe(original.getTime());
  });

  it('preserves ordering — later dates produce larger snowflakes', () => {
    const earlier = timestampToSnowflake(new Date('2023-01-01'));
    const later = timestampToSnowflake(new Date('2024-01-01'));
    expect(BigInt(later)).toBeGreaterThan(BigInt(earlier));
  });
});
