import { readdirSync, readFileSync } from 'fs';
import { join, extname } from 'path';
import { config } from '../config.js';
import logger from '../utils/logger.js';

interface TemplateConfig {
  name: string;
  image: string;
  ports: number[];
  cpu: number;
  memory: number;
  disk: number;
  environment: Record<string, string>;
  volumes: string[];
  command?: string[];
}

function parseYamlBasic(content: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = content.split('\n');
  let currentKey: string | null = null;
  let currentArray: unknown[] = [];
  let inArray = false;
  let inEnvironment = false;
  const envObj: Record<string, string> = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (inEnvironment) {
      if (trimmed.startsWith('- ')) {
        const [key, ...vals] = trimmed.slice(2).split(':');
        if (key && vals.length) {
          envObj[key.trim()] = vals.join(':').trim();
        }
        continue;
      } else {
        result['environment'] = envObj;
        inEnvironment = false;
      }
    }

    if (inArray) {
      if (trimmed.startsWith('- ')) {
        currentArray.push(trimmed.slice(2).trim());
        continue;
      } else {
        if (currentKey) result[currentKey] = currentArray;
        currentArray = [];
        inArray = false;
        currentKey = null;
      }
    }

    if (trimmed.startsWith('- ')) {
      currentArray.push(trimmed.slice(2).trim());
      inArray = true;
      continue;
    }

    const sepIndex = trimmed.indexOf(':');
    if (sepIndex === -1) continue;

    const key = trimmed.slice(0, sepIndex).trim();
    let value: unknown = trimmed.slice(sepIndex + 1).trim();

    if (value === '') {
      if (key === 'environment') {
        inEnvironment = true;
        continue;
      }
      inArray = true;
      currentKey = key;
      currentArray = [];
      continue;
    }

    const numVal = Number(value);
    if (!isNaN(numVal) && value !== '') {
      value = numVal;
    }

    if (value === 'true') value = true;
    else if (value === 'false') value = false;

    result[key] = value;
  }

  if (inArray && currentKey) result[currentKey] = currentArray;
  if (inEnvironment) result['environment'] = envObj;

  return result;
}

export function getAvailableTemplates(): string[] {
  try {
    const files = readdirSync(config.lxdeTemplateDir);
    return files
      .filter((f) => extname(f).toLowerCase() === '.yml' || extname(f).toLowerCase() === '.yaml')
      .map((f) => f.replace(/\.ya?ml$/, ''));
  } catch (err) {
    logger.warn(`Could not read template directory ${config.lxdeTemplateDir}`, err);
    return ['ubuntu-lxde', 'debian-lxde', 'alpine-lxde'];
  }
}

export function parseTemplate(name: string): TemplateConfig {
  const filePath = join(config.lxdeTemplateDir, `${name}.yml`);

  try {
    const content = readFileSync(filePath, 'utf-8');
    const raw = parseYamlBasic(content);

    return {
      name: (raw.name as string) || name,
      image: (raw.image as string) || 'lxdpanel/lxde:latest',
      ports: (raw.ports as number[]) || [8080, 5900],
      cpu: (raw.cpu as number) || 2,
      memory: (raw.memory as number) || 1024,
      disk: (raw.disk as number) || 20,
      environment: (raw.environment as Record<string, string>) || {},
      volumes: (raw.volumes as string[]) || [],
      command: raw.command as string[] | undefined,
    };
  } catch (err) {
    logger.warn(`Template ${name} not found, using defaults`, err);
    return {
      name,
      image: 'lxdpanel/lxde:latest',
      ports: [8080, 5900],
      cpu: 2,
      memory: 1024,
      disk: 20,
      environment: {},
      volumes: [],
    };
  }
}

export function buildContainerConfig(
  templateName: string,
  overrides: Partial<TemplateConfig>
): TemplateConfig {
  const template = parseTemplate(templateName);
  return {
    ...template,
    ...overrides,
    environment: { ...template.environment, ...(overrides.environment || {}) },
    volumes: [...template.volumes, ...(overrides.volumes || [])],
  };
}
