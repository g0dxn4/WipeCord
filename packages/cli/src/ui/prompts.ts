import { input, confirm, select, checkbox } from '@inquirer/prompts';
import chalk from 'chalk';
import type { DiscordGuild, DiscordChannel, MessageInfo } from '@wipecord/core';

export async function promptToken(existing?: string): Promise<string> {
  if (existing) {
    const masked = existing.slice(0, 6) + '...' + existing.slice(-4);
    const useExisting = await confirm({
      message: `Use stored token (${chalk.dim(masked)})?`,
      default: true,
    });
    if (useExisting) return existing;
  }

  return input({
    message: 'Enter your Discord token:',
    validate: (val) => val.trim().length > 0 || 'Token cannot be empty',
  });
}

export async function promptSource(): Promise<'export' | 'live'> {
  return select({
    message: 'How would you like to find your messages?',
    choices: [
      {
        name: 'Discord Data Export (recommended — faster, more complete)',
        value: 'export' as const,
      },
      {
        name: 'Live scan (searches Discord API directly)',
        value: 'live' as const,
      },
    ],
  });
}

export async function promptExportPath(): Promise<string> {
  return input({
    message: 'Path to your Discord data export (ZIP or extracted folder):',
    validate: (val) => val.trim().length > 0 || 'Path cannot be empty',
  });
}

export async function promptServers(guilds: DiscordGuild[]): Promise<string[]> {
  if (guilds.length === 0) return [];

  const choices = guilds.map((g) => ({
    name: g.name,
    value: g.id,
  }));

  return checkbox({
    message: 'Select servers to scan (space to toggle, enter to confirm):',
    choices,
  });
}

export async function promptChannels(channels: DiscordChannel[]): Promise<string[]> {
  if (channels.length === 0) return [];

  const choices = channels.map((c) => ({
    name: c.name ?? `Channel (${c.id})`,
    value: c.id,
  }));

  return checkbox({
    message: 'Select channels:',
    choices,
  });
}

export async function promptDateRange(): Promise<{ before?: string; after?: string }> {
  const useFilter = await confirm({
    message: 'Filter by date range?',
    default: false,
  });

  if (!useFilter) return {};

  const after = await input({
    message: 'Delete messages AFTER this date (YYYY-MM-DD, leave empty for no limit):',
    default: '',
  });

  const before = await input({
    message: 'Delete messages BEFORE this date (YYYY-MM-DD, leave empty for no limit):',
    default: '',
  });

  return {
    after: after || undefined,
    before: before || undefined,
  };
}

export async function promptConfirmWipe(
  messageCount: number,
  channelCount: number,
): Promise<boolean> {
  console.log('');
  console.log(
    chalk.bold.red(`  This will permanently delete ${messageCount.toLocaleString()} messages`),
  );
  console.log(chalk.dim(`  across ${channelCount} channels`));
  console.log('');

  return confirm({
    message: 'Proceed with deletion?',
    default: false,
  });
}

export async function promptPreview(messages: MessageInfo[]): Promise<boolean> {
  if (messages.length === 0) {
    console.log(chalk.dim('  No messages to preview.'));
    return false;
  }

  console.log(
    chalk.bold(`\n  Sample messages (showing up to ${Math.min(messages.length, 10)}):\n`),
  );

  for (const msg of messages.slice(0, 10)) {
    const date = chalk.dim(new Date(msg.timestamp).toLocaleDateString());
    const channel = chalk.cyan(msg.channelName);
    const server = msg.serverName ? chalk.magenta(msg.serverName) + ' > ' : '';
    const content = msg.content.length > 80 ? msg.content.slice(0, 80) + '...' : msg.content;
    console.log(`  ${date} ${server}${channel}`);
    console.log(chalk.dim(`    ${content}`));
  }

  console.log('');
  return confirm({ message: 'Continue?', default: true });
}
