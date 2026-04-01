import { describe, it, expect, beforeEach } from 'vitest';
import { ProgressTracker } from '../engine/progress.js';

describe('ProgressTracker', () => {
  let tracker: ProgressTracker;

  beforeEach(() => {
    tracker = new ProgressTracker();
  });

  it('starts with zero stats', () => {
    tracker.start(100);
    const stats = tracker.stats;
    expect(stats.deleted).toBe(0);
    expect(stats.failed).toBe(0);
    expect(stats.skipped).toBe(0);
    expect(stats.total).toBe(100);
  });

  it('tracks deletions', () => {
    tracker.start(10);
    tracker.recordDelete();
    tracker.recordDelete();
    expect(tracker.stats.deleted).toBe(2);
  });

  it('tracks failures', () => {
    tracker.start(10);
    tracker.recordFailure();
    expect(tracker.stats.failed).toBe(1);
  });

  it('tracks skips', () => {
    tracker.start(10);
    tracker.recordSkip();
    expect(tracker.stats.skipped).toBe(1);
  });

  it('calculates percentage', () => {
    tracker.start(10);
    tracker.recordDelete();
    tracker.recordDelete();
    tracker.recordDelete();
    const progress = tracker.getProgress('general', 'test', {
      id: '1',
      channelId: 'ch1',
      timestamp: '2024-01-01',
    });
    expect(progress.percent).toBe(30);
  });

  it('returns 0% for zero total', () => {
    tracker.start(0);
    const progress = tracker.getProgress('general', 'test', {
      id: '1',
      channelId: 'ch1',
      timestamp: '2024-01-01',
    });
    expect(progress.percent).toBe(0);
  });

  it('includes current message info', () => {
    tracker.start(5);
    const progress = tracker.getProgress('general', 'Hello world', {
      id: '123',
      channelId: 'ch1',
      timestamp: '2024-01-15T10:00:00Z',
    });
    expect(progress.current.id).toBe('123');
    expect(progress.current.channelName).toBe('general');
    expect(progress.current.content).toBe('Hello world');
  });

  it('estimates remaining time based on rolling average', async () => {
    tracker.start(100);

    // Simulate some deletions with timing
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 10));
      tracker.recordDelete();
    }

    const progress = tracker.getProgress('ch', 'msg', {
      id: '1',
      channelId: 'ch1',
      timestamp: '2024-01-01',
    });

    expect(progress.estimatedRemaining).toBeGreaterThan(0);
    expect(progress.rate).toBeGreaterThan(0);
    expect(progress.elapsed).toBeGreaterThan(0);
  });

  it('reports correct counts in progress', () => {
    tracker.start(20);
    tracker.recordDelete();
    tracker.recordDelete();
    tracker.recordFailure();
    tracker.recordSkip();

    const progress = tracker.getProgress('ch', 'msg', {
      id: '1',
      channelId: 'ch1',
      timestamp: '2024-01-01',
    });

    expect(progress.deleted).toBe(2);
    expect(progress.failed).toBe(1);
    expect(progress.skipped).toBe(1);
    expect(progress.total).toBe(20);
  });
});
