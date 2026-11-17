import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../../../../shared/i18n';

@Component({
  selector: 'fs-not-found',
  imports: [TPipe, RouterLink],
  template: `<div class="container" style="padding-top:3rem"><h1>{{ 'Page not found' | t }}</h1><a routerLink="/" class="btn btn-primary">{{ 'Go to the homepage' | t }}</a></div>`,
})
export class NotFoundPage {}
