import type { Command } from 'commander';
import { InputError, IoError } from '../../core/errors.js';
import { PRODUCT_NAME } from '../../identity.js';
import { DEFAULT_WEB_PORT, startWebServer } from '../../web/server.js';

interface ServeCliOptions {
  port: string;
}

function parsePort(value: string): number {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new InputError(`Invalid --port value "${value}": must be an integer from 1 to 65535.`);
  }
  const port = Number(trimmed);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new InputError(`Invalid --port value "${value}": must be an integer from 1 to 65535.`);
  }
  return port;
}

export function registerServeCommand(program: Command): void {
  program
    .command('serve')
    .description('Start a local web UI bound to 127.0.0.1')
    .option('-p, --port <port>', 'Port to listen on', String(DEFAULT_WEB_PORT))
    .action(async (options: ServeCliOptions) => {
      const port = parsePort(options.port);
      let started;
      try {
        started = await startWebServer({ port });
      } catch (error) {
        throw new IoError(
          `Could not start web server on 127.0.0.1:${port}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      process.stdout.write(`${PRODUCT_NAME} local web UI: ${started.url}\nPress Ctrl+C to stop.\n`);
      await new Promise<void>((resolve) => {
        started.server.once('close', resolve);
      });
    });
}
