#!/usr/bin/env node
import { runCli } from './run.js';
import { EXIT_CODES } from './exit-codes.js';

process.on('SIGINT', () => {
  process.exit(EXIT_CODES.SIGINT);
});

process.exitCode = await runCli(process.argv);
