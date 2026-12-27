import { Command, CommanderError } from 'commander';
import { registerCompileCommand } from './commands/compile.js';
import { registerConfigCommand } from './commands/config.js';
import { registerDoctorCommand } from './commands/doctor.js';
import { registerDeviceCommand } from './commands/device.js';
import { registerDomainsCommand } from './commands/domains.js';
import { registerLaunchCommand } from './commands/launch.js';
import { registerLayerCommand } from './commands/layer.js';
import { registerServeCommand } from './commands/serve.js';
import { EXIT_CODES } from './exit-codes.js';
import { ProcessExitError, UserError } from '../core/errors.js';
import { CLI_NAME, PRODUCT_NAME, TAGLINE, VERSION } from '../identity.js';

function writeErr(message: string): void {
  process.stderr.write(`${message}\n`);
}

export async function runCli(argv: string[] = process.argv): Promise<number> {
  const program = new Command();
  program
    .name(CLI_NAME)
    .description(`${PRODUCT_NAME} — ${TAGLINE}`)
    .version(VERSION, '-v, --version', 'output the version number')
    .showHelpAfterError()
    .exitOverride();

  registerCompileCommand(program);
  registerDomainsCommand(program);
  registerDeviceCommand(program);
  registerConfigCommand(program);
  registerDoctorCommand(program);
  registerServeCommand(program);
  registerLayerCommand(program);
  registerLaunchCommand(program);

  try {
    await program.parseAsync(argv);
    return EXIT_CODES.SUCCESS;
  } catch (error) {
    if (error instanceof CommanderError) {
      return error.exitCode === 0 ? EXIT_CODES.SUCCESS : EXIT_CODES.INVALID_INPUT;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      return EXIT_CODES.SIGINT;
    }
    if (error instanceof ProcessExitError) {
      return error.exitCode;
    }
    if (error instanceof UserError) {
      writeErr(`Error: ${error.message}`);
      return error.exitCode;
    }
    writeErr(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return EXIT_CODES.INTERNAL_ERROR;
  }
}
