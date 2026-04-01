import { readFile, writeFile, mkdir, chmod, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { existsSync } from 'node:fs';

const CONFIG_DIR = join(homedir(), '.wipecord');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');

export interface StoredConfig {
  token?: string;
  rateLimit?: {
    baseDelay?: number;
    maxDeletesPerMinute?: number;
  };
  archive?: {
    enabled?: boolean;
    directory?: string;
  };
}

async function ensureDir(): Promise<void> {
  if (!existsSync(CONFIG_DIR)) {
    await mkdir(CONFIG_DIR, { recursive: true });
    await chmod(CONFIG_DIR, 0o700);
  }
}

export async function loadConfig(): Promise<StoredConfig> {
  if (!existsSync(CONFIG_FILE)) return {};
  try {
    const content = await readFile(CONFIG_FILE, 'utf-8');
    return JSON.parse(content) as StoredConfig;
  } catch {
    return {};
  }
}

export async function saveConfig(config: StoredConfig): Promise<void> {
  await ensureDir();
  await writeFile(CONFIG_FILE, JSON.stringify(config, null, 2));
  await chmod(CONFIG_FILE, 0o600);
}

export async function getToken(): Promise<string | undefined> {
  // Environment variable takes precedence
  if (process.env['WIPECORD_TOKEN']) return process.env['WIPECORD_TOKEN'];
  const config = await loadConfig();
  return config.token;
}

export async function saveToken(token: string): Promise<void> {
  const config = await loadConfig();
  config.token = token;
  await saveConfig(config);
}

export async function clearToken(): Promise<void> {
  const config = await loadConfig();
  delete config.token;
  await saveConfig(config);
}

export async function checkPermissions(): Promise<boolean> {
  if (!existsSync(CONFIG_FILE)) return true;
  try {
    const s = await stat(CONFIG_FILE);
    const mode = s.mode & 0o777;
    return mode <= 0o600;
  } catch {
    return true;
  }
}
