/**
 * Przełącznik PL / UA. Słownik jest osadzony w stronie jako JSON (#i18n-dict),
 * a teksty są podmieniane po atrybutach data-i18n i data-i18n-attr="attr:klucz|attr:klucz".
 */
type Lang = 'pl' | 'ua';
type Dict = Record<Lang, Record<string, string>>;

const dict: Dict = JSON.parse(document.getElementById('i18n-dict')!.textContent || '{}');
const KEY = 'bt-lang';

function apply(lang: Lang) {
  // animacje cofają podział tekstu na linie, zanim teksty zostaną podmienione
  document.dispatchEvent(new Event('bt:lang'));
  const d = dict[lang];
  document.documentElement.lang = lang === 'ua' ? 'uk' : 'pl';
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const v = d[el.dataset.i18n!];
    if (v !== undefined) el.innerHTML = v;
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr!.split('|').forEach((pair) => {
      const [attr, key] = pair.split(':');
      const v = d[key];
      if (v !== undefined) el.setAttribute(attr, v);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  });
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
}

let saved: Lang = 'pl';
try {
  if (localStorage.getItem(KEY) === 'ua') saved = 'ua';
} catch {}
if (saved !== 'pl') apply(saved);

document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-lang]');
  if (btn) apply(btn.dataset.lang as Lang);
});
