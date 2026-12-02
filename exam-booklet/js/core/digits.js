/**
 * Arabic-Indic (٠-٩) and Persian (۰-۹) digits → Latin digits.
 * Students often type with an Arabic keyboard; every numeric field accepts both.
 */

export function toLatinDigits(value) {
  return String(value ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.') // Arabic decimal separator
    .replace(/،/g, ','); // Arabic comma
}

/**
 * Normalise an input's digits as the user types, keeping the caret in place.
 * @param {HTMLInputElement} input
 * @param {{ mode?: 'integer' | 'decimal' | 'any' }} options
 *   integer – keep digits only; decimal – digits and one "."; any – only convert digits.
 */
export function bindLatinDigits(input, { mode = 'any' } = {}) {
  input.addEventListener('input', () => {
    let value = toLatinDigits(input.value);
    if (mode === 'integer') value = value.replace(/[^0-9]/g, '');
    if (mode === 'decimal') {
      value = value.replace(/,/g, '.').replace(/[^0-9.]/g, '');
      const firstDot = value.indexOf('.');
      if (firstDot !== -1) value = value.slice(0, firstDot + 1) + value.slice(firstDot + 1).replace(/\./g, '');
    }
    if (value !== input.value) {
      const caret = input.selectionStart;
      input.value = value;
      try {
        input.setSelectionRange(caret, caret);
      } catch { /* not all input types support selection */ }
    }
  });
}

/** Parse a number from user text (accepts Arabic digits, "%", spaces). Returns NaN when invalid. */
export function parseNumber(value) {
  const clean = toLatinDigits(value).replace(/[%\s]/g, '').replace(/,/g, '.');
  if (clean === '' || !/^-?\d*\.?\d+$/.test(clean)) return Number.NaN;
  return Number(clean);
}
