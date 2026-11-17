import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { FarmApi } from '../farm-api';
import { SampleRequestForm } from '../components/sample-request-form';
import { MONTHS, PublicLot, kg, money } from '../../../../../shared/api';
import { FsDatePipe, TPipe, tr } from '../../../../../shared/i18n';

type State = { status: 'loading' } | { status: 'missing' } | { status: 'ok'; lot: PublicLot };

@Component({
  selector: 'fs-lot',
  imports: [TPipe, RouterLink, SampleRequestForm, FsDatePipe],
  template: `
    <div class="container page">
      @switch (state().status) {
        @case ('loading') { <p class="muted">{{ 'Loading…' | t }}</p> }
        @case ('missing') {
          <h1>{{ 'Lot not available' | t }}</h1>
          <p>{{ 'This lot is not (or no longer) offered. It may be sold out or expired.' | t }}</p>
          <a routerLink="/" fragment="lots" class="btn btn-primary">{{ 'See current lots' | t }}</a>
        }
        @case ('ok') {
          @let l = lot()!;
          <p class="origin">{{ 'Lot ·' | t }} <span class="code">{{ l.code }}</span></p>
          <h1>{{ l.product | t }} · {{ l.grade }}</h1>
          <p class="lead">{{ (l.farms.length === 1 ? '{volume} from one producer in Sri Lanka · indicative {min}–{max} per kg, {terms}' : '{volume} from {n} producers in Sri Lanka · indicative {min}–{max} per kg, {terms}')
              | t: { volume: kgs(l.volumeKg), n: l.farms.length, min: price(l.priceMinPerKg, l.currency), max: price(l.priceMaxPerKg, l.currency), terms: l.incoterm } }}</p>
          <div class="layout">
            <div>
              @if (l.photos.length) {
                <div class="photos" [class.single]="l.photos.length === 1">
                  @for (ph of l.photos; track ph.url) {
                    <figure><img [src]="ph.url" [width]="ph.width" [height]="ph.height" [alt]="ph.caption ?? (l.product | t)" loading="lazy">@if (ph.caption) { <figcaption>{{ ph.caption }}</figcaption> }</figure>
                  }
                </div>
              }
              <section class="card verified">
                <h2>{{ 'Graded at our hub' | t }} <span class="chip chip-teal">{{ 'Verified by FarmerSample' | t }}</span></h2>
                @if (l.hubGrading; as g) {
                  <dl class="facts">
                    <dt>{{ 'Grade' | t }}</dt><dd>{{ g.grade }}</dd>
                    @if (g.densityGramsPerLitre) { <dt>{{ 'Density' | t }}</dt><dd>{{ g.densityGramsPerLitre }} g/L</dd> }
                    @if (g.moisturePercent !== null) { <dt>{{ 'Moisture' | t }}</dt><dd>{{ g.moisturePercent }}%</dd> }
                    @if (g.cleanliness) { <dt>{{ 'Cleanliness' | t }}</dt><dd>{{ g.cleanliness | t }}</dd> }
                    <dt>{{ 'Graded on' | t }}</dt><dd>{{ g.gradedOn | fsDate }}</dd>
                  </dl>
                  <p class="muted small">
                    @if (l.bundled) { {{ 'Measured on the combined sample, mixed in proportion to each producer’s volume. Sealed samples are taken from this same mix.' | t }} }
                    @else { {{ 'Measured on the producer’s sample. Sealed samples are taken from this same sample.' | t }} }
                    {{ 'Lab reports (residues, aflatoxin) are added when a buyer is serious about the lot.' | t }}
                  </p>
                } @else { <p class="muted">{{ 'Grading in progress.' | t }}</p> }
              </section>

              <h2>{{ 'Producers' | t }}</h2>
              <table class="farms">
                <thead><tr><th>{{ 'Producer' | t }}</th><th>{{ 'Region' | t }}</th><th>{{ 'Share of lot' | t }}</th></tr></thead>
                <tbody>
                  @for (f of l.farms; track f.code) {
                    <tr><td><a [routerLink]="['/farms', f.code]">{{ f.name }}</a></td><td>{{ f.region | t }}</td><td>{{ f.sharePercent }}%</td></tr>
                  }
                </tbody>
              </table>

              <h2>{{ 'Offer details' | t }}</h2>
              <dl class="facts">
                <dt>{{ 'Volume' | t }}</dt><dd>{{ kgs(l.volumeKg) }} <span class="muted">{{ '(producer-supplied)' | t }}</span></dd>
                <dt>{{ 'Harvest' | t }}</dt><dd>{{ months(l.harvestMonths) || '—' }} <span class="muted">{{ '(producer-supplied)' | t }}</span></dd>
                <dt>{{ 'Indicative price' | t }}</dt><dd>{{ price(l.priceMinPerKg, l.currency) }}–{{ price(l.priceMaxPerKg, l.currency) }} {{ 'per kg' | t }}</dd>
                <dt>{{ 'Delivery terms' | t }}</dt><dd>{{ l.incoterm }}</dd>
                <dt>{{ 'Offer valid until' | t }}</dt><dd>{{ l.validUntil | fsDate }}</dd>
              </dl>
            </div>
            <aside class="card">
              <h3>{{ 'Order a sample of this lot' | t }}</h3>
              <p class="muted small">{{ 'We send a sealed, numbered sample from this lot. Paid sample ordering opens in 2027; until then we confirm each request by e-mail.' | t }}</p>
              <fs-sample-request-form [lotCode]="l.code" />
            </aside>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .page { padding-top: 2.5rem; }
    .origin { margin: 0 0 .5rem; font-size: .8rem; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--color-cinnamon); }
    .code { font-family: ui-monospace, monospace; letter-spacing: 0; color: var(--color-muted); }
    .lead { font-size: 1.1rem; max-width: 60ch; }
    .layout { display: grid; gap: 2rem; grid-template-columns: minmax(0, 1fr) 360px; align-items: start; margin-top: 1.5rem; }
    @media (max-width: 860px) { .layout { grid-template-columns: 1fr; } }
    .photos { display: grid; gap: .75rem; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); margin-bottom: 1.5rem; }
    .photos.single { grid-template-columns: 1fr; } .photos.single img { aspect-ratio: 16/9; }
    figure { margin: 0; } figure img { width: 100%; height: auto; aspect-ratio: 4/3; object-fit: cover; border-radius: var(--radius-card); display: block; }
    figcaption { font-size: .85rem; color: var(--color-muted); margin-top: .3rem; }
    .verified { border-left: 4px solid var(--color-teal); margin-bottom: 2rem; }
    .verified h2 { display: flex; gap: .75rem; align-items: center; flex-wrap: wrap; font-size: 1.35rem; }
    .facts { display: grid; grid-template-columns: max-content 1fr; gap: .45rem 1.5rem; margin: 0 0 1rem; }
    .facts dt { font-weight: 600; } .facts dd { margin: 0; }
    .farms { width: 100%; border-collapse: collapse; background: var(--color-surface); border-radius: var(--radius-card); overflow: hidden; margin-bottom: 2rem; }
    .farms th, .farms td { text-align: left; padding: .7rem .9rem; border-bottom: 1px solid var(--color-border); }
    .farms th { background: #EFE9D8; font-size: .85rem; }
    .small { font-size: .88rem; }
    aside { position: sticky; top: 80px; }
  `,
})
export class LotPage {
  private api = inject(FarmApi);
  private title = inject(Title);
  code = input.required<string>();
  protected months = (m: number[]) => m.map(x => tr(MONTHS[x - 1])).join(', ');
  protected kgs = kg;
  protected price = money;

  protected state = toSignal(
    toObservable(this.code).pipe(
      switchMap(code => this.api.lot(code).pipe(
        map(lot => ({ status: 'ok', lot }) as State),
        catchError(() => of({ status: 'missing' } as State)),
        startWith({ status: 'loading' } as State))),
      tap(s => this.title.setTitle(s.status === 'ok' ? `${s.lot.product} ${s.lot.grade} · lot ${s.lot.code} — FarmerSample.com` : 'FarmerSample.com'))),
    { initialValue: { status: 'loading' } as State });
  protected lot = computed(() => { const s = this.state(); return s.status === 'ok' ? s.lot : null; });
}
