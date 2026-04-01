import type { Command } from 'commander';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { existsSync } from 'node:fs';
import { confirm } from '@inquirer/prompts';
import chalk from 'chalk';

const WIPECORD_DIR = join(homedir(), '.wipecord');

export function registerCleanupCommand(program: Command): void {
  program
    .command('cleanup')
    .description('Remove WipeCord local data')
    .option('--all', 'Remove everything (~/.wipecord/)')
    .option('--state', 'Remove resume state only')
    .option('--archives', 'Remove message archives only')
    .option('--config', 'Remove config (including token)')
    .action(
      async (options: { all?: boolean; state?: boolean; archives?: boolean; config?: boolean }) => {
        if (!existsSync(WIPECORD_DIR)) {
          console.log(chalk.dim('Nothing to clean up (~/.wipecord/ does not exist).'));
          return;
        }

        const targets: { path: string; label: string }[] = [];

        if (options.all) {
          targets.push({ path: WIPECORD_DIR, label: 'everything' });
        } else {
          if (options.state) {
            targets.push({ path: join(WIPECORD_DIR, 'state'), label: 'resume state' });
          }
          if (options.archives) {
            targets.push({ path: join(WIPECORD_DIR, 'archives'), label: 'message archives' });
          }
          if (options.config) {
            targets.push({ path: join(WIPECORD_DIR, 'config.json'), label: 'config (token)' });
          }
        }

        // Interactive if no flags
        if (targets.length === 0) {
          const confirmed = await confirm({
            message: `Remove all WipeCord data at ${chalk.dim(WIPECORD_DIR)}?`,
            default: false,
          });
          if (!confirmed) return;
          targets.push({ path: WIPECORD_DIR, label: 'everything' });
        }

        for (const target of targets) {
          if (!existsSync(target.path)) {
            console.log(chalk.dim(`  ${target.label}: not found, skipping`));
            continue;
          }
          await rm(target.path, { recursive: true, force: true });
          console.log(chalk.green(`  Removed ${target.label}`));
        }
      },
    );
}
