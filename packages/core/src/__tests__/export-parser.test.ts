import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseExportDirectory } from '../export-parser/parser.js';
import { mapMessages, buildExportChannel } from '../export-parser/mapper.js';
import { MOCK_EXPORT_INDEX, MOCK_EXPORT_MESSAGES } from './fixtures/discord-data.js';

describe('mapMessages', () => {
  it('parses valid export messages', () => {
    const result = mapMessages(MOCK_EXPORT_MESSAGES);
    expect(result).toHaveLength(3);
    expect(result[0]?.ID).toBe('5001');
    expect(result[0]?.Contents).toBe('Hello world');
  });

  it('skips invalid messages', () => {
    const raw = [
      ...MOCK_EXPORT_MESSAGES,
      { invalid: true }, // Missing required fields
      { ID: '999' }, // Missing Timestamp, Contents, Attachments
      'not an object',
    ];
    const result = mapMessages(raw);
    expect(result).toHaveLength(3); // Only the valid ones
  });

  it('returns empty for empty input', () => {
    expect(mapMessages([])).toHaveLength(0);
  });
});

describe('buildExportChannel', () => {
  it('builds a channel with parsed messages', () => {
    const channel = buildExportChannel('1001', 'general', MOCK_EXPORT_MESSAGES);
    expect(channel.id).toBe('1001');
    expect(channel.name).toBe('general');
    expect(channel.messages).toHaveLength(3);
  });

  it('handles empty messages', () => {
    const channel = buildExportChannel('1001', 'general', []);
    expect(channel.messages).toHaveLength(0);
  });
});

describe('parseExportDirectory', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'wipecord-test-'));

    // Create export structure
    const messagesDir = join(tempDir, 'messages');
    await mkdir(messagesDir);
    await writeFile(join(messagesDir, 'index.json'), JSON.stringify(MOCK_EXPORT_INDEX));

    // Channel 1001
    const ch1Dir = join(messagesDir, 'c1001');
    await mkdir(ch1Dir);
    await writeFile(
      join(ch1Dir, 'messages.json'),
      JSON.stringify(MOCK_EXPORT_MESSAGES.slice(0, 2)),
    );

    // Channel 1002
    const ch2Dir = join(messagesDir, 'c1002');
    await mkdir(ch2Dir);
    await writeFile(join(ch2Dir, 'messages.json'), JSON.stringify([MOCK_EXPORT_MESSAGES[2]]));

    // Channel 2001 (DM, empty)
    const dmDir = join(messagesDir, 'c2001');
    await mkdir(dmDir);
    await writeFile(join(dmDir, 'messages.json'), '[]');
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('parses all channels with messages', async () => {
    const result = await parseExportDirectory(tempDir);
    expect(result.channels).toHaveLength(2); // c2001 is empty, excluded
    expect(result.totalMessages).toBe(3);
  });

  it('maps channel names from index', async () => {
    const result = await parseExportDirectory(tempDir);
    const names = result.channels.map((c) => c.name).sort();
    expect(names).toEqual(['Test Server - general', 'Test Server - random']);
  });

  it('calls onChannel callback for each parsed channel', async () => {
    const channels: string[] = [];
    await parseExportDirectory(tempDir, {
      onChannel: (name) => channels.push(name),
    });
    expect(channels).toHaveLength(2);
  });

  it('throws for invalid directory (no messages folder)', async () => {
    const emptyDir = await mkdtemp(join(tmpdir(), 'wipecord-empty-'));
    await expect(parseExportDirectory(emptyDir)).rejects.toThrow('no "messages" folder');
    await rm(emptyDir, { recursive: true, force: true });
  });

  it('handles channels with no messages.json gracefully', async () => {
    // Add a channel dir without messages.json
    const badDir = join(tempDir, 'messages', 'c9999');
    await mkdir(badDir);
    const result = await parseExportDirectory(tempDir);
    // Should still parse the valid channels
    expect(result.channels.length).toBeGreaterThanOrEqual(2);
  });
});
