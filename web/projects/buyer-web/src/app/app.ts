import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { LanguageSwitch, TPipe } from '../../../../shared/i18n';

@Component({
  selector: 'app-root',
  imports: [TPipe, LanguageSwitch, RouterOutlet, RouterLink],
  template: `
    <a class="visually-hidden" href="#main">{{ 'Skip to content' | t }}</a>
    <header class="site-header">
      <div class="container bar">
        <a routerLink="/" class="brand" [aria-label]="'FarmerSample.com home' | t">
          <picture>
            <source media="(max-width: 640px)" srcset="favicon.svg">
            <img src="brand/wordmark.svg" [alt]="'FarmerSample.com' | t" width="393" height="40">
          </picture>
        </a>
        <nav [aria-label]="'Main' | t">
          <a routerLink="/" fragment="lots">{{ 'Lots' | t }}</a>
          <a routerLink="/" fragment="producers">{{ 'Producers' | t }}</a>
          <a routerLink="/" fragment="how-it-works">{{ 'How it works' | t }}</a>
          <fs-language-switch />
          <a routerLink="/request-sample" class="btn btn-primary">{{ 'Order samples' | t }}</a>
        </nav>
      </div>
    </header>
    <main id="main"><router-outlet /></main>
    <footer class="site-footer on-dark">
      <div class="container foot">
        <div>
          <img src="brand/wordmark-reversed.svg" [alt]="'FarmerSample.com' | t" width="393" height="40" class="foot-logo">
          <p class="tagline">{{ 'Verified at origin. Traded worldwide.' | t }}</p>
          <p class="descriptor">{{ 'Sri Lanka · Spices · Direct from Farmers' | t }}</p>
        </div>
        <p class="legal">{{ 'FarmerSample.com is operated by VSR Partners SL (Spain) with Saj Company (Sri Lanka).' | t }}</p>
      </div>
    </footer>
  `,
  styles: `
    .site-header { background: var(--color-surface); border-bottom: 1px solid var(--color-border); position: sticky; top: 0; z-index: 10; }
    .bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 64px; }
    .brand { display: flex; } .brand img { height: 40px; width: auto; display: block; }
    @media (max-width: 640px) { .brand img { height: 40px; width: 40px; border-radius: 9px; } }
    .foot-logo { width: min(393px, 100%); height: auto; display: block; }
    nav { display: flex; align-items: center; gap: 1.25rem; }
    nav a { white-space: nowrap; }
    nav a:not(.btn) { color: var(--color-primary); text-decoration: none; font-weight: 600; font-size: .95rem; }
    nav a:not(.btn):hover { text-decoration: underline; }
    @media (max-width: 640px) { nav a:not(.btn) { display: none; } nav { gap: .6rem; } nav .btn { padding: .55rem .7rem; white-space: normal; } }
    fs-language-switch { color: var(--color-primary); }
    :host-context(html:lang(si)) nav { gap: 1rem; font-size: .95rem; }
    .site-footer { background: var(--color-primary); color: var(--color-background); margin-top: 4rem; padding: 2.5rem 0; }
    .foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1.5rem; align-items: flex-end; }
    .tagline { font-family: var(--font-display); font-size: 1.1rem; margin: .75rem 0 .25rem; }
    .descriptor, .legal { opacity: .8; font-size: .85rem; margin: 0; }
  `,
})
export class App {}
