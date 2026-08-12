import {
  CUSTOM_ELEMENTS_SCHEMA,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
  // allow the <web-fragment> custom element in the template
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class App {
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly count = signal(0);
  protected readonly doubled = computed(() => this.count() * 2);

  /** rendered on the server, replayed on the client — proves SSR + hydration */
  protected readonly renderedBy = signal(
    isPlatformBrowser(this.platformId) ? 'browser (hydrated)' : 'server (SSR)',
  );

  protected readonly hostLocation = signal(
    isPlatformBrowser(this.platformId)
      ? `${location.pathname} · "${document.title}"`
      : 'rendering on the server…',
  );

  increment() {
    this.count.update((value) => value + 1);
  }
}
