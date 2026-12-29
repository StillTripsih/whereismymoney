import { editMoney, ungroup } from './money-edit';
import { calculate } from './finance';

// The editable string has exactly the offsets the browser sees.
// Grouping belongs on the closed amount and the accessible description.
export function readMoney(value, decimal) {
  const raw = ungroup(value).replace(/,/g, '.').replace(/÷/g, '/')
    .replace(/×/g, '*').replace(/−/g, '-');
  if (raw.length > 150 || /[^\d.+*/()-]/.test(raw) ||
      (!decimal && raw.includes('.')) || /\.\d*\./.test(raw))
    throw Error('Проверьте сумму');
  return raw;
}

export function pressMoney(raw, key, start, end, currency, decimal, fractional) {
  if (key === '=' && fractional) {
    const value = String(calculate(raw, false));
    return { value: readMoney(value, true), caret: value.length };
  }
  const result = editMoney(raw, key, start, end, decimal ? currency : 'THB');
  // Backspace can join two decimal operands. Allow further deletion.
  if (key !== '⌫') readMoney(result.value, decimal);
  return result;
}

// Keep the range on blur as Safari may transfer focus before click.
// Never infer a key or a caret from viewport coordinates.
export function moneyController() {
  let previous = null;
  let start = 0, end = 0;
  function sync(value) {
    if (value !== previous) {
      previous = value;
      start = end = value.length;
    }
  }
  function capture(el) {
    previous = el.value;
    start = el.selectionStart ?? previous.length;
    end = el.selectionEnd ?? start;
  }
  function apply(el, result, commit) {
    previous = result.value;
    start = end = result.caret;
    el.value = previous;
    if (el.ownerDocument.activeElement !== el) el.focus({ preventScroll: true });
    el.setSelectionRange(start, end);
    commit(previous);
  }
  function press(el, key, currency, decimal, fractional, commit) {
    sync(el.value);
    if (el.ownerDocument.activeElement === el) capture(el);
    const result = pressMoney(el.value, key, start, end, currency, decimal, fractional);
    apply(el, result, commit);
  }
  function native(el, decimal, commit) {
    const value = readMoney(el.value, decimal);
    const caret = ungroup(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
    apply(el, { value, caret }, commit);
  }
  return { sync, capture, press, native };
}
