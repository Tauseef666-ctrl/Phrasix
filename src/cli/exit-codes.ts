export const EXIT_CODES = {
  SUCCESS: 0,
  INTERNAL_ERROR: 1,
  INVALID_INPUT: 2,
  VALIDATION_FAILURE: 3,
  IO_ERROR: 4,
  SIGINT: 130,
} as const;

export type ExitCode = (typeof EXIT_CODES)[keyof typeof EXIT_CODES];
