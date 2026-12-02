/**
 * TFS shared shell: language, theme and the small footer every page ends with.
 *
 * A page loads this file, adds its own strings with TFS.add({ en: {...}, ar: {...}, ... })
 * and marks text in the HTML with data-i18n="key" (text) or data-i18n-attr="placeholder:key;title:key"
 * (attributes). Scripts read the current language with TFS.lang and translate with TFS.t(key, vars).
 */
(function () {
  'use strict';

  const script = document.currentScript;
  const ROOT = new URL('../../', script.src).href;

  const LANGUAGES = [
    { code: 'ar', name: 'العربية', dir: 'rtl' },
    { code: 'en', name: 'English', dir: 'ltr' },
    { code: 'hi', name: 'हिन्दी', dir: 'ltr' },
    { code: 'bn', name: 'বাংলা', dir: 'ltr' },
    { code: 'ur', name: 'اردو', dir: 'rtl' },
  ];
  const KEY_LANG = 'tfs.lang';
  const KEY_THEME = 'tfs.theme';

  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* private mode: the choice lasts for this visit only */
      }
    },
  };

  const strings = {};
  const listeners = [];

  const COMMON = {
    en: { home: 'All tools', language: 'Language', theme: 'Light or dark', close: 'Close', cancel: 'Cancel', confirm: 'Confirm', ok: 'OK', notice: 'Notice' },
    ar: { home: 'كل الأدوات', language: 'اللغة', theme: 'فاتح أو داكن', close: 'إغلاق', cancel: 'إلغاء', confirm: 'تأكيد', ok: 'حسنًا', notice: 'تنبيه' },
    hi: { home: 'सभी टूल', language: 'भाषा', theme: 'हल्का या गहरा', close: 'बंद करें', cancel: 'रद्द करें', confirm: 'पक्का करें', ok: 'ठीक है', notice: 'सूचना' },
    bn: { home: 'সব টুল', language: 'ভাষা', theme: 'হালকা বা গাঢ়', close: 'বন্ধ করুন', cancel: 'বাতিল', confirm: 'নিশ্চিত করুন', ok: 'ঠিক আছে', notice: 'বিজ্ঞপ্তি' },
    ur: { home: 'تمام ٹولز', language: 'زبان', theme: 'ہلکا یا گہرا', close: 'بند کریں', cancel: 'منسوخ کریں', confirm: 'تصدیق کریں', ok: 'ٹھیک ہے', notice: 'اطلاع' },
  };

  function add(dictionary) {
    for (const [code, words] of Object.entries(dictionary)) strings[code] = { ...strings[code], ...words };
  }
  add(COMMON);

  const supported = (code) => LANGUAGES.find((l) => l.code === code);

  function pickLanguage() {
    const saved = store.get(KEY_LANG);
    if (supported(saved)) return saved;
    for (const tag of navigator.languages || [navigator.language || '']) {
      const base = String(tag).toLowerCase().split('-')[0];
      if (supported(base)) return base;
    }
    return 'ar';
  }

  const TFS = {
    root: ROOT,
    languages: LANGUAGES,
    lang: pickLanguage(),
    get dir() {
      return supported(this.lang).dir;
    },
    add,
    /** The text for a key in the current language, else English; {name} marks are replaced from vars. */
    t(key, vars) {
      let text = strings[this.lang]?.[key] ?? strings.en?.[key] ?? key;
      if (vars) for (const [name, value] of Object.entries(vars)) text = text.split(`{${name}}`).join(value);
      return text;
    },
    /** Run now (once the page is ready) and again whenever the language changes. */
    onLang(fn) {
      listeners.push(fn);
      if (document.readyState !== 'loading') fn(this.lang);
    },
    setLang(code) {
      if (!supported(code)) return;
      this.lang = code;
      store.set(KEY_LANG, code);
      apply();
    },
  };
  window.TFS = TFS;

  /* ------------------------------------------------------------------ theme -- */

  function setTheme(theme, remember) {
    document.documentElement.dataset.theme = theme;
    if (remember) store.set(KEY_THEME, theme);
    document.querySelector('.foot__theme')?.setAttribute('aria-pressed', String(theme === 'dark'));
  }
  setTheme(store.get(KEY_THEME) || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), false);

  /* ------------------------------------------------------------ translation -- */

  let ready = false;

  function apply() {
    const lang = supported(TFS.lang);
    document.documentElement.lang = lang.code;
    document.documentElement.dir = lang.dir;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = TFS.t(el.dataset.i18n);
    for (const el of document.querySelectorAll('[data-i18n-attr]')) {
      for (const pair of el.dataset.i18nAttr.split(';')) {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (attr && key) el.setAttribute(attr, TFS.t(key));
      }
    }
    const title = strings[TFS.lang]?.pageTitle ?? strings.en?.pageTitle;
    if (title) document.title = `${title} · TFS`;
    const text = strings[TFS.lang]?.pageDescription ?? strings.en?.pageDescription;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && text) meta.content = text;
    buildFooter();
    for (const fn of listeners) fn(TFS.lang);
  }

  /* ----------------------------------------------------------------- footer -- */

  function buildFooter() {
    let foot = document.querySelector('.foot');
    if (!foot) {
      foot = document.createElement('footer');
      foot.className = 'foot';
      (document.querySelector('.page') || document.body).append(foot);
    }
    const isHome = document.body.dataset.home === 'true';
    const options = LANGUAGES.map(
      (l) => `<option value="${l.code}"${l.code === TFS.lang ? ' selected' : ''}>${l.name}</option>`,
    ).join('');
    const dark = document.documentElement.dataset.theme === 'dark';
    foot.innerHTML = `
      ${isHome ? '' : `<a class="foot__home" href="${ROOT}">${TFS.t('home')}</a>`}
      <label class="foot__lang"><span class="sr-only">${TFS.t('language')}</span>
        <select class="select" aria-label="${TFS.t('language')}">${options}</select></label>
      <button class="foot__theme icon-btn" type="button" title="${TFS.t('theme')}" aria-label="${TFS.t('theme')}" aria-pressed="${dark}">
        <svg class="icon" viewBox="0 0 24 24"><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></g><path class="moon" d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>
      </button>`;
    buildBack(isHome);
    foot.querySelector('select').addEventListener('change', (e) => TFS.setLang(e.target.value));
    foot.querySelector('.foot__theme').addEventListener('click', () => {
      setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* A visible way back to the home page, at the top of every page except the home page. */
  function buildBack(isHome) {
    let back = document.querySelector('.topback');
    if (isHome) { if (back) back.remove(); return; }
    if (!back) {
      back = document.createElement('a');
      back.className = 'btn btn--sm topback';
      back.href = ROOT;
      const page = document.querySelector('.page');
      if (page) page.prepend(back); else document.body.prepend(back);
    }
    back.innerHTML = `<svg class="icon icon--flip" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg><span>${TFS.t('home')}</span>`;
  }

  function start() {
    ready = true;
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  void ready;
})();
