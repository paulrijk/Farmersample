import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FarmPhoto, StaffApi, errorText } from '../staff-api';
import { FsDatePipe, TPipe, trServer } from '../../../../../shared/i18n';

@Component({
  selector: 'bo-farm-photos',
  imports: [TPipe, FormsModule, RouterLink, FsDatePipe],
  template: `
    @if (kind() === 'lot') {
      <p class="muted"><a routerLink="/lots">{{ 'Lots' | t }}</a> / <a [routerLink]="['/lots', id()]">{{ title() }}</a></p>
      <h1>{{ 'Photos' | t }} — {{ title() }}</h1>
      <p class="muted">{{ 'Photos of the product itself: the graded sample, the bags, the drying floor. Buyers see a photo after it is reviewed and the lot is published. No recognisable people here; photos of people belong with the farm, where consent is recorded. Buyers get a re-encoded copy without location or camera data; the original stays private.' | t }}</p>
    } @else {
      <p class="muted"><a routerLink="/farms">{{ 'Farms' | t }}</a> / {{ title() }}</p>
      <h1>{{ 'Photos' | t }} — {{ title() }}</h1>
      <p class="muted">{{ 'Buyers only see a photo after it is reviewed, and only if the farmer gave photo consent with a signed form. They get a re-encoded copy without location or camera data; the original stays private.' | t }}</p>
    }

    <form class="card upload" (ngSubmit)="upload()">
      <div class="field"><label for="ph-file">{{ 'Photo (JPEG, PNG or WebP, max 15 MB)' | t }}</label>
        <input id="ph-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" (change)="pick($event)"></div>
      <div class="field"><label for="ph-cap">{{ 'Caption' | t }} <span class="muted">{{ '(shown to buyers)' | t }}</span></label><input id="ph-cap" name="cap" [(ngModel)]="caption" maxlength="300" [placeholder]="kind() === 'lot' ? 'e.g. The graded sample of this lot' : 'e.g. Drying pepper on the estate'"></div>
      @if (kind() === 'farm') { <label class="check"><input type="checkbox" name="people" [(ngModel)]="showsPeople"> {{ 'Recognisable people are in this photo' | t }}</label> }
      @if (uploadError()) { <p class="form-error" role="alert">{{ uploadError() }}</p> }
      <button class="btn btn-primary" [disabled]="!file || busy()">{{ (busy() ? 'Uploading…' : 'Upload') | t }}</button>
    </form>

    <div class="grid">
      @for (p of photos(); track p.id) {
        <article class="card photo">
          <img [src]="p.imageUrl"  [alt]="p.caption ?? ('Photo' | t)" loading="lazy">
          <div class="meta">
            <div class="chips">
              <span class="chip" [class.chip-gold]="p.status === 'PendingReview'" [class.chip-cinnamon]="p.status === 'Rejected'">{{ statusText(p.status) | t }}</span>
              @if (p.showsPeople) { <span class="chip chip-teal">{{ 'People' | t }}</span> }
              @if (p.visibleToBuyers) { <span class="chip">{{ 'Visible to buyers' | t }}</span> }
            </div>
            @if (p.caption) { <p>{{ p.caption }}</p> }
            @if (!p.visibleToBuyers && p.notVisibleBecause) { <p class="muted small">{{ 'Not visible:' | t }} {{ server(p.notVisibleBecause) }}</p> }
            <p class="muted small">{{ 'Uploaded {date} by {name}' | t: { date: (p.uploadedAt | fsDate), name: p.uploadedBy } }}@if (p.reviewedBy) { · {{ 'reviewed by {name}' | t: { name: p.reviewedBy } }} }@if (p.reviewNote) { · "{{ p.reviewNote }}" }</p>
            @if (reviewing() === p.id) {
              <div class="review">
                <label class="check"><input type="checkbox" name="chk" [(ngModel)]="checked"> {{ (kind() === 'lot' ? 'I checked: no recognisable people, names, signboards, number plates or phone numbers are readable' : 'I checked: no names, signboards, number plates or phone numbers are readable') | t }}</label>
                <div class="field"><label [for]="'note' + p.id">{{ 'Note' | t }} <span class="muted">{{ '(required when rejecting)' | t }}</span></label><input [id]="'note' + p.id" [name]="'note' + p.id" [(ngModel)]="note"></div>
                @if (reviewError()) { <p class="form-error" role="alert">{{ reviewError() }}</p> }
                <div class="buttons">
                  <button class="btn btn-ghost sm" (click)="review(p, false)">{{ 'Reject' | t }}</button>
                  <button class="btn btn-primary sm" (click)="review(p, true)" [disabled]="!checked">{{ 'Mark buyer-safe' | t }}</button>
                </div>
              </div>
            } @else { <button class="btn btn-ghost sm" (click)="startReview(p)">{{ (p.status === 'PendingReview' ? 'Review' : 'Review again') | t }}</button> }
          </div>
        </article>
      } @empty { <p class="muted">{{ 'No photos yet.' | t }}</p> }
    </div>
  `,
  styles: `
    .upload { max-width: 640px; margin-bottom: 1.5rem; } .check { display: flex; gap: .5rem; align-items: flex-start; font-weight: 400; margin-bottom: 1rem; } .check input { width: auto; margin-top: .25rem; }
    .grid { display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
    .photo { padding: 0; overflow: hidden; } .photo img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; background: #eee; }
    .meta { padding: 1rem; } .meta p { margin: .4rem 0 0; } .chips { display: flex; gap: .35rem; flex-wrap: wrap; }
    .small { font-size: .82rem; } .sm { padding: .4rem .7rem; font-size: .85rem; margin-top: .6rem; }
    .review { margin-top: .75rem; border-top: 1px solid var(--color-border); padding-top: .75rem; } .buttons { display: flex; gap: .5rem; justify-content: flex-end; }
  `,
})
export class FarmPhotosPage implements OnInit {
  private api = inject(StaffApi);
  id = input.required<string>();
  /** 'farm' (default) or 'lot', set by the route. */
  kind = input<'farm' | 'lot'>('farm');
  protected title = signal('');
  protected photos = signal<FarmPhoto[]>([]);
  protected busy = signal(false);
  protected uploadError = signal<string | null>(null);
  protected reviewing = signal<string | null>(null);
  protected reviewError = signal<string | null>(null);
  protected file: File | null = null;
  protected caption = ''; protected showsPeople = false; protected checked = false; protected note = '';

  async ngOnInit() {
    if (this.kind() === 'lot') { const l = await firstValueFrom(this.api.lot(this.id())); this.title.set(`${l.code} · ${l.product} ${l.grade}`); }
    else { const farms = await firstValueFrom(this.api.farms()); this.title.set(farms.find(f => f.id === this.id())?.name ?? ''); }
    await this.load();
  }
  private async load() { this.photos.set(await firstValueFrom(this.kind() === 'lot' ? this.api.lotPhotos(this.id()) : this.api.photos(this.id()))); }
  protected server = trServer;
  protected statusText = (s: string) => ({ PendingReview: 'Needs review', BuyerSafe: 'Buyer-safe', Rejected: 'Rejected' } as Record<string, string>)[s] ?? s;

  pick(e: Event) { this.file = (e.target as HTMLInputElement).files?.[0] ?? null; }

  async upload() {
    if (!this.file) return;
    this.busy.set(true); this.uploadError.set(null);
    try {
      await firstValueFrom(this.kind() === 'lot' ? this.api.uploadLotPhoto(this.id(), this.file, this.caption) : this.api.uploadPhoto(this.id(), this.file, this.caption, this.showsPeople));
      this.caption = ''; this.showsPeople = false; this.file = null;
      (document.getElementById('ph-file') as HTMLInputElement).value = '';
      await this.load();
    } catch (e) { this.uploadError.set(errorText(e)); }
    finally { this.busy.set(false); }
  }

  startReview(p: FarmPhoto) { this.reviewing.set(p.id); this.checked = false; this.note = ''; this.reviewError.set(null); }

  async review(p: FarmPhoto, buyerSafe: boolean) {
    this.reviewError.set(null);
    try { await firstValueFrom(this.kind() === 'lot' ? this.api.reviewLotPhoto(p.id, buyerSafe, this.checked, this.note || null) : this.api.reviewPhoto(p.id, buyerSafe, this.checked, this.note || null)); this.reviewing.set(null); await this.load(); }
    catch (e) { this.reviewError.set(errorText(e)); }
  }
}
