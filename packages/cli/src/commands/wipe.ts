import type { Command } from 'commander';
import ora from 'ora';
import chalk from 'chalk';
import { Wiper } from '@wipecord/core';
import { getToken } from '../config/store.js';
import {
  promptToken,
  promptSource,
  promptExportPath,
  promptDateRange,
  promptConfirmWipe,
  promptPreview,
} from '../ui/prompts.js';
import { attachProgressBar } from '../ui/progress.js';
import { banner, formatCount, formatResult, formatError } from '../ui/format.js';

export function registerWipeCommand(program: Command): void {
  program
    .command('wipe')
    .description('Delete your Discord messages')
    .option('--export <path>', 'Use Discord data export for message discovery')
    .option('--server <name>', 'Target specific server')
    .option('--channel <name>', 'Target specific channel')
    .option('--dm <username>', 'Target specific DM')
    .option('--all', 'Target all servers and DMs')
    .option('--before <date>', 'Delete messages before date (YYYY-MM-DD)')
    .option('--after <date>', 'Delete messages after date (YYYY-MM-DD)')
    .option('--contains <text>', 'Delete messages containing text')
    .option('--dry-run', 'Preview only, do not delete')
    .option('--confirm', 'Skip confirmation prompt')
    .option('--resume', 'Resume an interrupted session')
    .option('--delay <ms>', 'Base delay between deletions (min: 1000)', '1000')
    .option('--max-rate <n>', 'Max deletions per minute (max: 30)', '30')
    .option('--no-archive', 'Do not archive messages before deletion')
    .option('--json', 'Output as JSON')
    .option('--quiet', 'Minimal output')
    .action(async (options) => {
      if (!options.quiet) {
        console.log(banner);
      }

      // Get token
      let token = await getToken();
      if (!token) {
        if (options.json) {
          console.log(JSON.stringify({ error: 'No token configured' }));
          process.exit(2);
        }
        token = await promptToken();
      }

      // Build config
      const config = {
        token,
        filters: {
          servers: options.server ? [options.server] : undefined,
          channels: options.channel ? [options.channel] : undefined,
          dms: options.dm ? [options.dm] : undefined,
          before: options.before ? new Date(options.before) : undefined,
          after: options.after ? new Date(options.after) : undefined,
          contains: options.contains,
        },
        rateLimit: {
          baseDelay: Math.max(1000, parseInt(options.delay, 10)),
          maxDeletesPerMinute: Math.min(30, parseInt(options.maxRate, 10)),
        },
        archive: {
          enabled: options.archive !== false,
        },
      };

      const wiper = new Wiper(config);

      // Authenticate
      const authSpinner = ora('Authenticating...').start();
      try {
        const user = await wiper.authenticate();
        authSpinner.succeed(`Logged in as ${chalk.bold(user.username)}`);
      } catch (error) {
        authSpinner.fail(error instanceof Error ? error.message : 'Auth failed');
        process.exit(2);
      }

      // Resume check
      if (options.resume) {
        const resumed = await wiper.resume();
        if (resumed) {
          console.log(
            chalk.green(
              `  Resuming previous session: ${formatCount(resumed.messages.length)} messages remaining`,
            ),
          );
        } else {
          console.log(chalk.dim('  No incomplete session found.'));
          return;
        }
      } else {
        // Determine source
        let source: 'export' | 'live';
        let exportPath: string | undefined;

        if (options.export) {
          source = 'export';
          exportPath = options.export;
        } else if (!options.quiet && !options.json) {
          // Interactive mode
          source = await promptSource();
          if (source === 'export') {
            exportPath = await promptExportPath();
          }
        } else {
          source = 'live';
        }

        // Date range prompt in interactive mode
        if (!options.before && !options.after && !options.json && !options.quiet && !options.all) {
          const dates = await promptDateRange();
          if (dates.after) config.filters.after = new Date(dates.after);
          if (dates.before) config.filters.before = new Date(dates.before);
        }

        // Scan
        const scanSpinner = ora('Scanning for messages...').start();

        wiper.on('scan:progress', (event) => {
          scanSpinner.text = `Scanning ${event.channel}... (${event.found} found)`;
        });

        try {
          if (source === 'export' && exportPath) {
            await wiper.scanFromExport(exportPath);
          } else {
            await wiper.scanLive();
          }
        } catch (error) {
          scanSpinner.fail(error instanceof Error ? error.message : 'Scan failed');
          process.exit(1);
        }

        const preview = wiper.preview();
        scanSpinner.succeed(
          `Found ${formatCount(preview.total)} messages across ${formatCount(preview.channels)} channels`,
        );

        if (preview.total === 0) {
          console.log(chalk.dim('\n  No messages match your filters.'));
          process.exit(5);
        }

        // Preview
        if (options.dryRun) {
          if (options.json) {
            console.log(
              JSON.stringify({
                total: preview.total,
                channels: preview.channels,
                sample: preview.messages,
              }),
            );
          } else {
            await promptPreview(preview.messages);
          }
          return;
        }

        // Show preview in interactive mode
        if (!options.json && !options.quiet) {
          const shouldContinue = await promptPreview(preview.messages);
          if (!shouldContinue) return;
        }
      }

      // Confirm
      const preview = wiper.preview();
      if (!options.confirm && !options.json) {
        const confirmed = await promptConfirmWipe(preview.total, preview.channels);
        if (!confirmed) {
          console.log(chalk.dim('  Cancelled.'));
          process.exit(4);
        }
      }

      // Handle Ctrl+C gracefully
      process.on('SIGINT', () => {
        console.log(chalk.yellow('\n  Stopping... (saving state for resume)'));
        wiper.abort();
      });

      // Execute
      const cleanup = options.json || options.quiet ? () => {} : attachProgressBar(wiper);

      try {
        const result = await wiper.execute();

        cleanup();

        if (options.json) {
          console.log(JSON.stringify(result));
        } else if (!options.quiet) {
          console.log(formatResult(result));
        }
      } catch (error) {
        cleanup();
        if (error instanceof Error && error.message.includes('Token expired')) {
          console.log(formatError('Token expired. Run: wipecord auth'));
          process.exit(2);
        }
        console.log(formatError(error instanceof Error ? error.message : 'Wipe failed'));
        process.exit(1);
      }
    });
}
