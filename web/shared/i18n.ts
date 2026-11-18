import { Component, Injectable, Pipe, PipeTransform, inject, signal } from '@angular/core';
import { SI } from './i18n.si';

export type Lang = 'en' | 'si';
const MONTH_KEYS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
type Params = Record<string, string | number | null | undefined>;

/**
 * Translations. The KEY IS THE ENGLISH TEXT, so templates stay readable and a missing translation
 * falls back to English. Sinhala texts live in i18n.si.ts. Placeholders: {name}.
 * Messages that come from the server in English are translated by pattern (see server()).
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(this.initial());
  private patterns: [RegExp, string][] | null = null;

  constructor() { bindI18n(this); this.apply(this.lang()); }

  setLang(lang: Lang) {
    this.lang.set(lang);
    try { localStorage.setItem('fs_lang', lang); } catch { /* private mode: keep for this visit only */ }
    this.apply(lang);
  }

  t(key: string, params?: Params): string {
    const text = this.lang() === 'si' ? SI[key] ?? key : key;
    return params ? text.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name] ?? '') : m)) : text;
  }

  /** Translates an English message produced by the server, e.g. "Batch SB-1 has not been graded yet.". */
  server(message: string | null | undefined): string {
    if (!message || this.lang() !== 'si') return message ?? '';
    if (SI[message]) return SI[message];
    this.patterns ??= Object.entries(SI).filter(([k]) => /\{\d\}/.test(k)).map(([k, v]) =>
      [new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)') + '$'), v] as [RegExp, string]);
    // Several sentences in one message (e.g. password rules): translate each one.
    const parts = message.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) ?? [message];
    const one = (s: string) => {
      if (SI[s]) return SI[s];
      for (const [re, out] of this.patterns!) { const m = re.exec(s); if (m) return out.replace(/\{(\d)\}/g, (_, i) => m[+i + 1] ?? ''); }
      return s;
    };
    const whole = one(message);
    return whole !== message ? whole : parts.map(one).join(' ');
  }

  private initial(): Lang {
    try {
      const fromUrl = new URLSearchParams(location.search).get('lang');
      if (fromUrl === 'si' || fromUrl === 'en') { localStorage.setItem('fs_lang', fromUrl); return fromUrl; }
      const saved = localStorage.getItem('fs_lang');
      if (saved === 'si' || saved === 'en') return saved;
    } catch { /* ignore */ }
    return inSriLanka() ? 'si' : 'en';
  }

  private apply(lang: Lang) { document.documentElement.lang = lang; }
}

/**
 * First visit without a saved choice: Sinhala for visitors in Sri Lanka, English elsewhere.
 * Uses the device's time zone (only Sri Lanka uses Asia/Colombo), so no location lookup or outside service is needed.
 */
export function inSriLanka(): boolean {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Colombo'; } catch { return false; }
}

/** {{ 'English text' | t }} or {{ 'Hello {name}' | t: { name } }}. Impure so it follows the language switch. */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(key: string | null | undefined, params?: Params): string { return key ? this.i18n.t(key, params) : ''; }
}

/** Dates in the chosen language: {{ value | fsDate }} (9 Nov 2026), 'short' (9 Nov) or 'time' (9 Nov 2026, 14:05). */
@Pipe({ name: 'fsDate', pure: false })
export class FsDatePipe implements PipeTransform {
  private i18n = inject(I18n);
  transform(value: string | Date | null | undefined, style: 'medium' | 'short' | 'time' = 'medium'): string {
    if (!value) return '';
    const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const date = typeof value === 'string' ? new Date(dateOnly ? value + 'T00:00:00' : value) : value;
    const options: Intl.DateTimeFormatOptions = style === 'short' ? { day: 'numeric', month: 'short' }
      : style === 'time' ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    if (this.i18n.lang() === 'si') {
      // Written out by hand: not every browser ships Sinhala date names.
      const month = this.i18n.t(MONTH_KEYS[date.getMonth()]);
      const day = `${month} ${date.getDate()}`;
      const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      return style === 'short' ? day : style === 'time' ? `${date.getFullYear()} ${day}, ${time}` : `${date.getFullYear()} ${day}`;
    }
    return new Intl.DateTimeFormat('en-GB', options).format(date);
  }
}

@Component({
  selector: 'fs-language-switch',
  template: `
    <div class="switch" role="group" aria-label="Language">
      <button type="button" [class.on]="i18n.lang() === 'en'" [attr.aria-pressed]="i18n.lang() === 'en'" (click)="i18n.setLang('en')" lang="en">English</button>
      <button type="button" [class.on]="i18n.lang() === 'si'" [attr.aria-pressed]="i18n.lang() === 'si'" (click)="i18n.setLang('si')" lang="si">සිංහල</button>
    </div>
  `,
  styles: `
    .switch { display: inline-flex; border: 1px solid currentColor; border-radius: 999px; overflow: hidden; opacity: .9; }
    button { background: transparent; color: inherit; border: 0; padding: .3rem .7rem; font: 600 .8rem/1.2 var(--font-body); cursor: pointer; }
    button.on { background: var(--color-accent); color: var(--color-text); }
    button:not(.on):hover { background: rgba(127,127,127,.15); }
  `,
})
export class LanguageSwitch { protected i18n = inject(I18n); }

// For messages built in code (not in a template): tr('Saved {code}.', { code }).
let instance: I18n | null = null;
export const tr = (key: string, params?: Params) => instance ? instance.t(key, params) : key;
export const trServer = (message: string | null | undefined) => instance ? instance.server(message) : message ?? '';
function bindI18n(i18n: I18n) { instance = i18n; }
