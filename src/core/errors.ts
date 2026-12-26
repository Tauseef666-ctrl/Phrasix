import { EXIT_CODES, type ExitCode } from '../cli/exit-codes.js';

export class UserError extends Error {
  readonly exitCode: ExitCode;

  constructor(message: string, exitCode: ExitCode = EXIT_CODES.INTERNAL_ERROR) {
    super(message);
    this.name = 'UserError';
    this.exitCode = exitCode;
  }
}

export class InputError extends UserError {
  constructor(message: string) {
    super(message, EXIT_CODES.INVALID_INPUT);
    this.name = 'InputError';
  }
}

export class ValidationError extends UserError {
  constructor(message: string) {
    super(message, EXIT_CODES.VALIDATION_FAILURE);
    this.name = 'ValidationError';
  }
}

export class IoError extends UserError {
  constructor(message: string) {
    super(message, EXIT_CODES.IO_ERROR);
    this.name = 'IoError';
  }
}

export class ProcessExitError extends Error {
  readonly exitCode: number;

  constructor(exitCode: number) {
    super(`Process exited with code ${exitCode}`);
    this.name = 'ProcessExitError';
    this.exitCode = exitCode;
  }
}
