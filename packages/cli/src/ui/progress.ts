import cliProgress from 'cli-progress';
import chalk from 'chalk';
import type { Wiper } from '@wipecord/core';
import { formatDuration } from './format.js';

/**
 * Attach a CLI progress bar to a Wiper instance.
 * Returns a cleanup function.
 */
export function attachProgressBar(wiper: Wiper): () => void {
  const bar = new cliProgress.SingleBar({
    format: `  ${chalk.cyan('{bar}')} ${chalk.bold('{percentage}%')} | {deleted}/{total} | {rate} msg/min | ETA: {eta_formatted}`,
    barCompleteChar: '\u2588',
    barIncompleteChar: '\u2591',
    hideCursor: true,
    clearOnComplete: false,
    stopOnComplete: true,
  });

  let started = false;

  const onStart = (event: { total: number }) => {
    bar.start(event.total, 0, {
      deleted: 0,
      total: event.total,
      rate: '0',
      eta_formatted: 'calculating...',
    });
    started = true;
  };

  const onProgress = (event: {
    deleted: number;
    total: number;
    percent: number;
    rate: number;
    estimatedRemaining: number;
  }) => {
    if (!started) return;
    bar.update(event.deleted, {
      deleted: event.deleted,
      total: event.total,
      rate: event.rate.toString(),
      eta_formatted: formatDuration(event.estimatedRemaining),
    });
  };

  const onRateLimit = (event: { retryAfter: number }) => {
    if (started) {
      bar.update({ eta_formatted: `rate limited (${event.retryAfter.toFixed(1)}s)` });
    }
  };

  const onPaused = () => {
    if (started) {
      bar.update({ eta_formatted: chalk.yellow('paused') });
    }
  };

  const onComplete = () => {
    if (started) bar.stop();
  };

  wiper.on('delete:start', onStart);
  wiper.on('delete:progress', onProgress);
  wiper.on('rate-limited', onRateLimit);
  wiper.on('paused', onPaused);
  wiper.on('complete', onComplete);

  return () => {
    if (started) bar.stop();
    wiper.off('delete:start', onStart);
    wiper.off('delete:progress', onProgress);
    wiper.off('rate-limited', onRateLimit);
    wiper.off('paused', onPaused);
    wiper.off('complete', onComplete);
  };
}
