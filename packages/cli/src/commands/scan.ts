import type { Command } from 'commander';
import ora from 'ora';
import chalk from 'chalk';
import { Wiper } from '@wipecord/core';
import { getToken } from '../config/store.js';
import { formatCount, formatError } from '../ui/format.js';

export function registerScanCommand(program: Command): void {
  program
    .command('scan')
    .description('Discover your messages across Discord')
    .option('--export <path>', 'Scan from a Discord data export (ZIP or folder)')
    .option('--server <name>', 'Scan specific server only')
    .option('--dms', 'Scan DMs only')
    .option('--json', 'Output as JSON')
    .action(
      async (options: { export?: string; server?: string; dms?: boolean; json?: boolean }) => {
        const token = await getToken();
        if (!token) {
          console.log(formatError('No token configured. Run: wipecord auth'));
          process.exit(2);
        }

        const wiper = new Wiper({
          token,
          filters: {
            servers: options.server ? [options.server] : undefined,
          },
        });

        // Authenticate first for live scan
        if (!options.export) {
          const authSpinner = ora('Authenticating...').start();
          try {
            const user = await wiper.authenticate();
            authSpinner.succeed(`Logged in as ${chalk.bold(user.username)}`);
          } catch (error) {
            authSpinner.fail(error instanceof Error ? error.message : 'Auth failed');
            process.exit(2);
          }
        }

        const spinner = ora('Scanning...').start();
        let messageCount = 0;

        wiper.on('scan:progress', (event) => {
          messageCount = event.found;
          spinner.text = `Scanning ${event.channel}... (${messageCount} messages found)`;
        });

        try {
          const result = options.export
            ? await wiper.scanFromExport(options.export)
            : await wiper.scanLive();

          spinner.succeed(
            `Found ${formatCount(result.messages.length)} messages across ${formatCount(result.channels)} channels`,
          );

          if (options.json) {
            // Group by channel
            const grouped: Record<string, { server?: string; count: number }> = {};
            for (const msg of result.messages) {
              const key = msg.channelName;
              if (!grouped[key]) {
                grouped[key] = { server: msg.serverName, count: 0 };
              }
              grouped[key]!.count++;
            }
            console.log(
              JSON.stringify({ total: result.messages.length, channels: grouped }, null, 2),
            );
          } else {
            // Group and display as table
            const grouped = new Map<string, { server?: string; count: number }>();
            for (const msg of result.messages) {
              const key = `${msg.serverName ?? 'DM'}:${msg.channelName}`;
              const existing = grouped.get(key);
              if (existing) {
                existing.count++;
              } else {
                grouped.set(key, { server: msg.serverName, count: 1 });
              }
            }

            console.log('');
            console.log(chalk.bold('  Channel breakdown:'));
            console.log('');

            const sorted = [...grouped.entries()].sort((a, b) => b[1].count - a[1].count);
            for (const [key, value] of sorted) {
              const [server, channel] = key.split(':');
              const serverStr =
                server !== 'DM' ? chalk.magenta(server!) + ' > ' : chalk.dim('DM > ');
              console.log(
                `  ${serverStr}${chalk.cyan(channel!)} — ${formatCount(value.count)} messages`,
              );
            }
            console.log('');
          }
        } catch (error) {
          spinner.fail(error instanceof Error ? error.message : 'Scan failed');
          process.exit(1);
        }
      },
    );
}
