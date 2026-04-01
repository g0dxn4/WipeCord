import type { Command } from 'commander';
import ora from 'ora';
import chalk from 'chalk';
import { validateToken } from '@wipecord/core';
import { getToken, saveToken, clearToken, checkPermissions } from '../config/store.js';
import { promptToken } from '../ui/prompts.js';
import { formatUser, formatError, formatWarning } from '../ui/format.js';

export function registerAuthCommand(program: Command): void {
  program
    .command('auth')
    .description('Store and verify your Discord token')
    .option('--verify', 'Verify stored token without prompting')
    .option('--clear', 'Remove stored token')
    .action(async (options: { verify?: boolean; clear?: boolean }) => {
      if (options.clear) {
        await clearToken();
        console.log(chalk.green('Token cleared.'));
        return;
      }

      // Check file permissions
      const permsOk = await checkPermissions();
      if (!permsOk) {
        console.log(
          formatWarning(
            'Config file has overly permissive permissions. Run: chmod 600 ~/.wipecord/config.json',
          ),
        );
      }

      let token: string;

      if (options.verify) {
        const stored = await getToken();
        if (!stored) {
          console.log(formatError('No token stored. Run: wipecord auth'));
          process.exit(2);
        }
        token = stored;
      } else {
        const existing = await getToken();
        token = await promptToken(existing);
      }

      const spinner = ora('Validating token...').start();
      const result = await validateToken(token);

      if (result.valid && result.user) {
        spinner.succeed(`Authenticated as ${formatUser(result.user.id, result.user.username)}`);

        if (!options.verify) {
          await saveToken(token);
          console.log(chalk.dim('  Token saved to ~/.wipecord/config.json'));
        }
      } else {
        spinner.fail(result.error ?? 'Token validation failed');
        process.exit(2);
      }
    });
}
