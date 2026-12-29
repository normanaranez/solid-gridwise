/** Types for scripts/markup-parity.mjs (imported by tests/unit/markupParity.test.ts). */
export interface FileMarkup {
  classes: string[];
  data: string[];
}
/** By source path under `src/`. */
export type Markup = Record<string, FileMarkup>;
export interface MarkupDifference {
  file: string;
  kind: 'classes' | 'data';
  reactOnly: string[];
  solidOnly: string[];
}
export function stringLiterals(text: string): string[];
export function extractMarkup(files: { path: string; text: string }[]): Promise<Markup>;
export function compareMarkup(react: Markup, solid: Markup): MarkupDifference[];
