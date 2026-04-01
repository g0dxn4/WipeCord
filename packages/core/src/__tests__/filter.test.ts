import { describe, it, expect } from 'vitest';
import { applyFilters } from '../engine/filter.js';
import type { MessageInfo } from '../types/events.js';

const MESSAGES: MessageInfo[] = [
  {
    id: '1',
    channelId: 'ch1',
    channelName: 'general',
    serverName: 'Server A',
    content: 'Hello world',
    timestamp: '2024-01-15T10:00:00.000+00:00',
  },
  {
    id: '2',
    channelId: 'ch2',
    channelName: 'random',
    serverName: 'Server A',
    content: 'Another message',
    timestamp: '2024-03-20T15:30:00.000+00:00',
  },
  {
    id: '3',
    channelId: 'ch3',
    channelName: 'dev',
    serverName: 'Server B',
    content: 'Code review please',
    timestamp: '2024-06-01T08:00:00.000+00:00',
  },
  {
    id: '4',
    channelId: 'dm1',
    channelName: 'friend',
    serverName: undefined,
    content: 'Hey, how are you?',
    timestamp: '2024-08-10T12:00:00.000+00:00',
  },
  {
    id: '5',
    channelId: 'ch1',
    channelName: 'general',
    serverName: 'Server A',
    content: 'Secret keyword here',
    timestamp: '2024-09-01T09:00:00.000+00:00',
  },
];

describe('applyFilters', () => {
  it('returns all messages with empty filters', () => {
    const result = applyFilters(MESSAGES, {});
    expect(result).toHaveLength(5);
  });

  describe('server filter', () => {
    it('filters by server name (case insensitive)', () => {
      const result = applyFilters(MESSAGES, { servers: ['server a'] });
      expect(result).toHaveLength(3);
      expect(result.every((m) => m.serverName === 'Server A')).toBe(true);
    });

    it('filters by multiple servers', () => {
      const result = applyFilters(MESSAGES, { servers: ['Server A', 'Server B'] });
      expect(result).toHaveLength(4); // Excludes the DM
    });

    it('returns empty for non-existent server', () => {
      const result = applyFilters(MESSAGES, { servers: ['Nonexistent'] });
      expect(result).toHaveLength(0);
    });
  });

  describe('channel filter', () => {
    it('filters by channel name', () => {
      const result = applyFilters(MESSAGES, { channels: ['general'] });
      expect(result).toHaveLength(2);
    });

    it('filters by channel ID', () => {
      const result = applyFilters(MESSAGES, { channels: ['ch3'] });
      expect(result).toHaveLength(1);
      expect(result[0]?.channelName).toBe('dev');
    });
  });

  describe('DM filter', () => {
    it('filters DMs by name', () => {
      const result = applyFilters(MESSAGES, { dms: ['friend'] });
      expect(result).toHaveLength(1);
      expect(result[0]?.content).toBe('Hey, how are you?');
    });

    it('filters DMs by channel ID', () => {
      const result = applyFilters(MESSAGES, { dms: ['dm1'] });
      expect(result).toHaveLength(1);
    });

    it('excludes server messages from DM filter', () => {
      const result = applyFilters(MESSAGES, { dms: ['general'] });
      expect(result).toHaveLength(0); // 'general' has a serverName, so it's not a DM
    });
  });

  describe('date filter', () => {
    it('filters messages before a date', () => {
      const result = applyFilters(MESSAGES, { before: new Date('2024-04-01') });
      expect(result).toHaveLength(2);
      expect(result.map((m) => m.id)).toEqual(['1', '2']);
    });

    it('filters messages after a date', () => {
      const result = applyFilters(MESSAGES, { after: new Date('2024-07-01') });
      expect(result).toHaveLength(2);
      expect(result.map((m) => m.id)).toEqual(['4', '5']);
    });

    it('filters messages in a date range', () => {
      const result = applyFilters(MESSAGES, {
        after: new Date('2024-02-01'),
        before: new Date('2024-07-01'),
      });
      expect(result).toHaveLength(2);
      expect(result.map((m) => m.id)).toEqual(['2', '3']);
    });
  });

  describe('content filter', () => {
    it('filters by content substring (case insensitive)', () => {
      const result = applyFilters(MESSAGES, { contains: 'keyword' });
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe('5');
    });

    it('matches partial content', () => {
      const result = applyFilters(MESSAGES, { contains: 'hello' });
      expect(result).toHaveLength(1);
      expect(result[0]?.content).toBe('Hello world');
    });
  });

  describe('combined filters', () => {
    it('applies server + date filter', () => {
      const result = applyFilters(MESSAGES, {
        servers: ['Server A'],
        before: new Date('2024-04-01'),
      });
      expect(result).toHaveLength(2);
    });

    it('applies server + channel + content filter', () => {
      const result = applyFilters(MESSAGES, {
        servers: ['Server A'],
        channels: ['general'],
        contains: 'keyword',
      });
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe('5');
    });

    it('returns empty when filters exclude everything', () => {
      const result = applyFilters(MESSAGES, {
        servers: ['Server B'],
        contains: 'Hello',
      });
      expect(result).toHaveLength(0);
    });
  });
});
