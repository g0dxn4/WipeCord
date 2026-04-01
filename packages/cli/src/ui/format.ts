import chalk from 'chalk';
import type { MessageInfo, DeleteProgressEvent, WipeResult } from '@wipecord/core';

export const banner = `
${chalk.bold.hex('#5865F2')('WipeCord')} ${chalk.dim('— Delete your Discord messages')}
`;

export function formatUser(userId: string, username: string): string {
  return `${chalk.bold(username)} ${chalk.dim(`(${userId})`)}`;
}

export function formatChannel(name: string, id?: string): string {
  return id ? `${chalk.cyan(name)} ${chalk.dim(`(${id})`)}` : chalk.cyan(name);
}

export function formatServer(name: string): string {
  return chalk.magenta(name);
}

export function formatCount(n: number): string {
  return chalk.bold.yellow(n.toLocaleString());
}

export function formatMessage(msg: MessageInfo, maxLen = 60): string {
  const content = msg.content.length > maxLen ? msg.content.slice(0, maxLen) + '...' : msg.content;
  const time = chalk.dim(new Date(msg.timestamp).toLocaleDateString());
  const channel = chalk.cyan(msg.channelName);
  const server = msg.serverName ? chalk.magenta(msg.serverName) + ' > ' : '';
  return `${time} ${server}${channel}: ${content}`;
}

export function formatProgress(p: DeleteProgressEvent): string {
  const pct = chalk.bold(`${p.percent}%`);
  const counts = `${chalk.green(p.deleted)}/${p.total}`;
  const rate = chalk.dim(`${p.rate} msg/min`);
  const eta = formatDuration(p.estimatedRemaining);
  return `${pct} ${counts} deleted | ${rate} | ETA: ${eta}`;
}

export function formatResult(result: WipeResult): string {
  const lines = [
    '',
    chalk.bold.green('Done!'),
    `  Deleted:  ${chalk.green(result.deleted.toLocaleString())}`,
    `  Failed:   ${result.failed > 0 ? chalk.red(result.failed.toLocaleString()) : chalk.dim('0')}`,
    `  Skipped:  ${chalk.dim(result.skipped.toLocaleString())}`,
    `  Time:     ${formatDuration(result.elapsed)}`,
  ];
  if (result.archivePath) {
    lines.push(`  Archive:  ${chalk.dim(result.archivePath)}`);
  }
  return lines.join('\n');
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return '<1s';
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes < 60) return `${minutes}m ${remainingSeconds}s`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

export function formatError(message: string): string {
  return chalk.red(`Error: ${message}`);
}

export function formatWarning(message: string): string {
  return chalk.yellow(`Warning: ${message}`);
}
