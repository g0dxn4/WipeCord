import type { Command } from 'commander';
import ora from 'ora';
import chalk from 'chalk';
import { input, confirm } from '@inquirer/prompts';
import { validateToken } from '@wipecord/core';
import { saveToken } from '../config/store.js';
import { formatUser } from '../ui/format.js';

/**
 * Interactive first-run setup / onboarding.
 * Walks users through understanding WipeCord, getting their token, and data export.
 */
export async function runOnboarding(): Promise<boolean> {
  console.log('');
  console.log(chalk.bold.hex('#5865F2')('  WipeCord'));
  console.log(chalk.dim('  Delete your Discord messages. Exercise your right to data erasure.'));
  console.log('');

  // Welcome
  console.log(chalk.white("  Welcome! Before we start, here's what you should know:"));
  console.log('');
  console.log(
    `  ${chalk.hex('#5865F2')('1.')} ${chalk.white('100% local')}    — Your token never leaves your machine`,
  );
  console.log(
    `  ${chalk.hex('#5865F2')('2.')} ${chalk.white('Account safe')} — Human-like timing protects your account`,
  );
  console.log(
    `  ${chalk.hex('#5865F2')('3.')} ${chalk.white('Open source')}  — Every line of code is on GitHub`,
  );
  console.log(
    `  ${chalk.hex('#5865F2')('4.')} ${chalk.white('Reversible')}   — Messages are archived before deletion`,
  );
  console.log('');

  const ready = await confirm({
    message: 'Ready to set up?',
    default: true,
  });

  if (!ready) {
    console.log(chalk.dim('  No worries — run `wipecord setup` anytime.'));
    return false;
  }

  // Token guide
  console.log('');
  console.log(chalk.bold.white('  How to get your Discord token:'));
  console.log('');
  console.log(
    chalk.dim('  1. Open Discord in your ') +
      chalk.white('browser') +
      chalk.dim(' (discord.com/app)'),
  );
  console.log(
    chalk.dim('  2. Press ') + chalk.white('F12') + chalk.dim(' to open Developer Tools'),
  );
  console.log(chalk.dim('  3. Click the ') + chalk.white('Network') + chalk.dim(' tab'));
  console.log(chalk.dim('  4. Click any channel, then click a request to discord.com/api'));
  console.log(
    chalk.dim('  5. In Headers, find ') +
      chalk.white('"Authorization"') +
      chalk.dim(" — that's your token"),
  );
  console.log('');
  console.log(
    chalk.yellow('  ! Keep your token secret — anyone with it has full access to your account.'),
  );
  console.log(chalk.yellow('    WipeCord stores it locally with 600 permissions (owner-only).'));
  console.log('');

  // Token input
  const token = await input({
    message: 'Paste your Discord token:',
    validate: (val) => val.trim().length > 0 || 'Token cannot be empty',
  });

  const spinner = ora('Validating token...').start();
  const result = await validateToken(token.trim());

  if (!result.valid || !result.user) {
    spinner.fail(result.error ?? 'Invalid token');
    console.log(
      chalk.dim('  Check that you copied the full token. Run `wipecord setup` to try again.'),
    );
    return false;
  }

  spinner.succeed(`Authenticated as ${formatUser(result.user.id, result.user.username)}`);
  await saveToken(token.trim());
  console.log(chalk.dim('  Token saved to ~/.wipecord/config.json'));

  // Data export guide
  console.log('');
  console.log(chalk.bold.white('  Discord Data Export (optional, recommended):'));
  console.log('');
  console.log(chalk.dim("  Your data export is a ZIP with every message you've ever sent."));
  console.log(chalk.dim('  It makes scanning faster and more complete than the live API.'));
  console.log('');
  console.log(chalk.dim('  To request it:'));
  console.log(chalk.dim('  1. Discord Settings > ') + chalk.white('Data & Privacy'));
  console.log(chalk.dim('  2. Scroll down to ') + chalk.white('Request Your Data'));
  console.log(
    chalk.dim('  3. Click ') +
      chalk.white('Request Data') +
      chalk.dim(' — Discord will email you in 1-3 days'),
  );
  console.log(
    chalk.dim('  4. When ready, use: ') +
      chalk.cyan('wipecord wipe --export ~/Downloads/package.zip'),
  );
  console.log('');

  // Done
  console.log(chalk.green("  You're all set! Here's what to do next:"));
  console.log('');
  console.log(`  ${chalk.cyan('wipecord scan')}              See your servers, channels, and DMs`);
  console.log(`  ${chalk.cyan('wipecord wipe --dry-run')}    Preview what would be deleted`);
  console.log(`  ${chalk.cyan('wipecord wipe')}              Interactive deletion wizard`);
  console.log(`  ${chalk.cyan('wipecord --help')}            See all commands`);
  console.log('');

  return true;
}

export function registerSetupCommand(program: Command): void {
  program
    .command('setup')
    .description('Interactive first-time setup and onboarding')
    .action(async () => {
      await runOnboarding();
    });
}
