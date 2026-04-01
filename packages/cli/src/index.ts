#!/usr/bin/env node

import { Command } from 'commander';
import { registerAuthCommand } from './commands/auth.js';
import { registerScanCommand } from './commands/scan.js';
import { registerWipeCommand } from './commands/wipe.js';
import { registerCleanupCommand } from './commands/cleanup.js';
import { registerSetupCommand, runOnboarding } from './commands/setup.js';
import { getToken } from './config/store.js';

const program = new Command();

program
  .name('wipecord')
  .description('Delete your Discord messages. Exercise your right to data erasure.')
  .version('0.1.0');

registerSetupCommand(program);
registerAuthCommand(program);
registerScanCommand(program);
registerWipeCommand(program);
registerCleanupCommand(program);

// Auto-trigger onboarding if no token is stored and user ran a command that needs one
// (but not for help, version, setup, auth, or cleanup)
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const noAuthNeeded = ['setup', 'auth', 'cleanup', '--help', '-h', '--version', '-V', 'help'];
  const needsAuth = command && !noAuthNeeded.includes(command);

  if (needsAuth) {
    const token = await getToken();
    if (!token) {
      console.log('');
      console.log("\x1b[33m  No token configured. Let's get you set up first.\x1b[0m");
      const success = await runOnboarding();
      if (!success) {
        process.exit(2);
      }
    }
  }

  // If no command given at all, show onboarding or help
  if (args.length === 0) {
    const token = await getToken();
    if (!token) {
      await runOnboarding();
    } else {
      program.help();
    }
    return;
  }

  program.parse();
}

main();
