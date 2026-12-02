/**
 * Shared UI primitives: toasts and dialogs built on the native <dialog> element
 * (focus trapping, Esc to close and the backdrop come for free). Dialogs turn
 * into bottom sheets on phones through CSS.
 */
import { h, icon } from './dom.js';

/* ---------------------------------------------------------------- toasts -- */

let toastRegion;

export function toast(message, { duration = 2600 } = {}) {
  if (!toastRegion) {
    toastRegion = h('div', { class: 'toast-region', role: 'status', 'aria-live': 'polite' });
    document.body.append(toastRegion);
  }
  const el = h('div', { class: 'toast' }, message);
  toastRegion.append(el);
  setTimeout(() => {
    el.classList.add('toast--leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, duration);
}

/* --------------------------------------------------------------- dialogs -- */

/**
 * Build a dialog. Returns the <dialog> element (not yet open).
 * @param {{ title: string, body?: Node|Node[], footer?: Node|Node[], wide?: boolean, onClose?: Function }} options
 */
export function createDialog({ title, body = [], footer = [], wide = false, onClose } = {}) {
  const footerNodes = [footer].flat().filter(Boolean);
  const dialog = h(
    'dialog',
    { class: `dialog${wide ? ' dialog--wide' : ''}`, 'aria-label': title },
    h(
      'header',
      { class: 'dialog__header' },
      h('h2', { class: 'dialog__title' }, title),
      h('button', { class: 'icon-btn icon-btn--sm', type: 'button', 'aria-label': TFS.t('close'), onclick: () => dialog.close() }, icon('x')),
    ),
    h('div', { class: 'dialog__body' }, body),
    footerNodes.length ? h('footer', { class: 'dialog__footer' }, footerNodes) : null,
  );

  // Close when the backdrop (the dialog element itself) is clicked.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => onClose?.(dialog));
  return dialog;
}

/** Open a dialog that lives in the page markup or was built with createDialog(). */
export function openDialog(dialog) {
  if (!dialog.isConnected) document.body.append(dialog);
  if (!dialog.open) {
    dialog.showModal();
    // Focus the dialog itself rather than the close button; inputs that need
    // focus (prompts) take it explicitly afterwards.
    dialog.tabIndex = -1;
    dialog.focus({ preventScroll: true });
  }
  return dialog;
}

/** Build, open and auto-remove a throwaway dialog. */
export function showDialog(options) {
  const dialog = createDialog({
    ...options,
    onClose: (d) => {
      options.onClose?.(d);
      d.remove();
    },
  });
  return openDialog(dialog);
}

/** Promise-based confirmation. Resolves true when confirmed. */
export function confirmDialog({ title = TFS.t('confirm'), message, confirmText = TFS.t('confirm'), cancelText = TFS.t('cancel'), danger = false } = {}) {
  return new Promise((resolve) => {
    let result = false;
    const confirmBtn = h(
      'button',
      {
        class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`,
        type: 'button',
        onclick: () => {
          result = true;
          dialog.close();
        },
      },
      confirmText,
    );
    const dialog = showDialog({
      title,
      body: typeof message === 'string' ? h('p', { class: 'muted', style: 'white-space: pre-line' }, message) : message,
      footer: [h('button', { class: 'btn', type: 'button', onclick: () => dialog.close() }, cancelText), confirmBtn],
      onClose: () => resolve(result),
    });
    confirmBtn.focus();
  });
}

/** Promise-based single-field prompt. Resolves the trimmed value, or null when cancelled. */
export function promptDialog({ title, label, value = '', placeholder = '', confirmText = TFS.t('ok') } = {}) {
  return new Promise((resolve) => {
    let result = null;
    const input = h('input', { class: 'input', value, placeholder, autocomplete: 'off' });
    const form = h(
      'form',
      {
        class: 'field',
        onsubmit: (event) => {
          event.preventDefault();
          result = input.value.trim() || null;
          dialog.close();
        },
      },
      label ? h('label', { class: 'field__label' }, label) : null,
      input,
    );
    const dialog = showDialog({
      title,
      body: form,
      footer: [
        h('button', { class: 'btn', type: 'button', onclick: () => dialog.close() }, TFS.t('cancel')),
        h('button', { class: 'btn btn--primary', type: 'button', onclick: () => form.requestSubmit() }, confirmText),
      ],
      onClose: () => resolve(result),
    });
    input.focus();
    input.select();
  });
}

/** Simple information dialog. */
export function alertDialog({ title = TFS.t('notice'), message, okText = TFS.t('ok') } = {}) {
  return new Promise((resolve) => {
    const dialog = showDialog({
      title,
      body: typeof message === 'string' ? h('p', { class: 'muted', style: 'white-space: pre-line' }, message) : message,
      footer: h('button', { class: 'btn btn--primary', type: 'button', onclick: () => dialog.close() }, okText),
      onClose: () => resolve(),
    });
  });
}

/** Wire `<button data-dialog-open="id">` / `[data-dialog-close]` for dialogs written in HTML. */
export function bindDialogTriggers(root = document) {
  root.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-dialog-open]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.dialogOpen);
      if (dialog) openDialog(dialog);
      return;
    }
    const closer = event.target.closest('[data-dialog-close]');
    if (closer) closer.closest('dialog')?.close();
  });
  root.querySelectorAll?.('dialog.dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
}
