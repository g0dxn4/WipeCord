import type { DiscordUser, DiscordGuild, DiscordChannel } from '../../types/discord.js';

export const MOCK_USER: DiscordUser = {
  id: '123456789',
  username: 'testuser',
  discriminator: '0',
  global_name: 'Test User',
  avatar: 'abc123',
};

export const MOCK_GUILDS: DiscordGuild[] = [
  { id: '111', name: 'Test Server', icon: null, owner: false },
  { id: '222', name: 'Another Server', icon: null, owner: true },
];

export const MOCK_CHANNELS: DiscordChannel[] = [
  { id: '1001', type: 0, name: 'general', guild_id: '111' },
  { id: '1002', type: 0, name: 'random', guild_id: '111' },
  { id: '1003', type: 0, name: 'dev', guild_id: '222' },
];

export const MOCK_DM_CHANNELS: DiscordChannel[] = [
  {
    id: '2001',
    type: 1,
    recipients: [
      { id: '999', username: 'friend', discriminator: '0', global_name: 'Friend', avatar: null },
    ],
  },
];

export const MOCK_SEARCH_RESULT = {
  total_results: 3,
  messages: [
    [
      {
        id: '5001',
        content: 'Hello world',
        timestamp: '2024-01-15T10:00:00.000+00:00',
        author: MOCK_USER,
        channel_id: '1001',
      },
    ],
    [
      {
        id: '5002',
        content: 'Another message',
        timestamp: '2024-02-20T15:30:00.000+00:00',
        author: MOCK_USER,
        channel_id: '1001',
      },
    ],
    [
      {
        id: '5003',
        content: 'Third message',
        timestamp: '2024-06-01T08:00:00.000+00:00',
        author: MOCK_USER,
        channel_id: '1002',
      },
    ],
  ],
};

export const MOCK_EXPORT_INDEX: Record<string, string> = {
  c1001: 'Test Server - general',
  c1002: 'Test Server - random',
  c2001: 'Direct Message - friend',
};

export const MOCK_EXPORT_MESSAGES = [
  {
    ID: '5001',
    Timestamp: '2024-01-15T10:00:00.000+00:00',
    Contents: 'Hello world',
    Attachments: '',
  },
  {
    ID: '5002',
    Timestamp: '2024-02-20T15:30:00.000+00:00',
    Contents: 'Another message',
    Attachments: '',
  },
  {
    ID: '5003',
    Timestamp: '2024-06-01T08:00:00.000+00:00',
    Contents: 'Third message with keyword',
    Attachments: '',
  },
];

export const MOCK_TOKEN = 'mocked-test-token-not-real';
