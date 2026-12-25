import type { CompiledPrompt } from '../core/schema.js';

export function renderJson(prompt: CompiledPrompt): string {
  return `${JSON.stringify(prompt, null, 2)}\n`;
}
