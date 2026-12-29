/** What Shift types on the US layout, which shortcuts are written for. */
const SHIFTED: Record<string, string> = {
  '/': '?', '.': '>', ',': '<', ';': ':', "'": '"', '[': '{', ']': '}', '\\': '|', '-': '_', '=': '+', '`': '~',
};
const SHIFTED_SYMBOLS = new Set(Object.values(SHIFTED));

export interface HotkeySpelling {
  hotkey: string;
  /** Whether the key pressed is this spelling's to handle. */
  accepts: (event: KeyboardEvent) => boolean;
}

/**
 * The ways to register a shortcut. The hotkeys core for Solid 1 finds `Shift+/` by the key's place on a US keyboard only,
 * so on a German one `?` did nothing and `_` opened the shortcuts. Registering the typed symbol too makes it match as in
 * React's newer core (docs/DECISIONS.md S30).
 */
export function hotkeySpellings(hotkey: string): HotkeySpelling[] {
  const parts = hotkey.split('+');
  const symbol = SHIFTED[parts.at(-1) as string];
  if (!symbol || !parts.includes('Shift') || parts.includes('Alt')) return [{ hotkey, accepts: () => true }];
  return [
    // By its place, for layouts that type something else there, but not when that is another shortcut's symbol.
    { hotkey, accepts: (e) => !SHIFTED_SYMBOLS.has(e.key) },
    { hotkey: [...parts.slice(0, -1), symbol].join('+'), accepts: (e) => e.key === symbol && !e.code.startsWith('Digit') },
  ];
}
