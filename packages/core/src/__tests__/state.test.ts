import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { StateManager } from '../engine/state.js';
import type { WipeState } from '../engine/state.js';

describe('StateManager', () => {
  let tempDir: string;
  let manager: StateManager;

  const MOCK_STATE: WipeState = {
    sessionId: 'test-session',
    startedAt: '2024-01-15T10:00:00Z',
    filters: { servers: ['Test Server'] },
    queue: [
      {
        id: '1',
        channelId: 'ch1',
        channelName: 'general',
        content: 'msg1',
        timestamp: '2024-01-01',
      },
      {
        id: '2',
        channelId: 'ch1',
        channelName: 'general',
        content: 'msg2',
        timestamp: '2024-01-02',
      },
      {
        id: '3',
        channelId: 'ch2',
        channelName: 'random',
        content: 'msg3',
        timestamp: '2024-01-03',
      },
    ],
    completed: ['1'],
    failed: [],
    position: 1,
  };

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'wipecord-state-test-'));
    manager = new StateManager(tempDir);
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('saves and loads state', async () => {
    await manager.save(MOCK_STATE);
    const loaded = await manager.load('test-session');
    expect(loaded).not.toBeNull();
    expect(loaded?.sessionId).toBe('test-session');
    expect(loaded?.queue).toHaveLength(3);
    expect(loaded?.position).toBe(1);
  });

  it('returns null for non-existent session', async () => {
    const loaded = await manager.load('nonexistent');
    expect(loaded).toBeNull();
  });

  it('finds incomplete sessions', async () => {
    await manager.save(MOCK_STATE); // position 1, queue length 3 → incomplete
    const found = await manager.findIncomplete();
    expect(found).not.toBeNull();
    expect(found?.sessionId).toBe('test-session');
  });

  it('does not return completed sessions as incomplete', async () => {
    const completedState = { ...MOCK_STATE, position: 3 }; // position === queue.length
    await manager.save(completedState);
    const found = await manager.findIncomplete();
    expect(found).toBeNull();
  });

  it('deletes a session', async () => {
    await manager.save(MOCK_STATE);
    await manager.delete('test-session');
    const loaded = await manager.load('test-session');
    expect(loaded).toBeNull();
  });

  it('cleanup removes the entire state directory', async () => {
    await manager.save(MOCK_STATE);
    await manager.cleanup();
    const found = await manager.findIncomplete();
    expect(found).toBeNull();
  });

  it('handles concurrent saves', async () => {
    const state1 = { ...MOCK_STATE, sessionId: 'session-1', position: 0 };
    const state2 = { ...MOCK_STATE, sessionId: 'session-2', position: 1 };
    await Promise.all([manager.save(state1), manager.save(state2)]);

    const loaded1 = await manager.load('session-1');
    const loaded2 = await manager.load('session-2');
    expect(loaded1?.sessionId).toBe('session-1');
    expect(loaded2?.sessionId).toBe('session-2');
  });
});
