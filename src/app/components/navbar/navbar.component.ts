import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { Section } from '../../models/navigation.models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [TitleCasePipe],
  template: `
    <header class="topbar">
      <button class="mobile-menu" aria-label="Open navigation" (click)="menu.emit()">☰</button>
      <div class="breadcrumb"><span>Pet Puja</span><span class="crumb-slash">/</span><b>{{ activeSection === 'dashboard' ? 'Overview' : (activeSection | titlecase) }}</b></div>
      <div class="topbar-actions">
        <label class="global-search"><span>⌕</span><input aria-label="Search current view" [value]="query" (input)="search.emit($any($event.target).value)" placeholder="Search anything..."><kbd>⌘ K</kbd></label>
        <button class="icon-button notification-button" aria-label="Notifications" (click)="orders.emit()">♧<i></i></button>
        <div class="top-avatar">PS</div>
      </div>
    </header>
  `,
})
export class NavbarComponent {
  @Input({ required: true }) activeSection: Section = 'dashboard';
  @Input() query = '';
  @Output() menu = new EventEmitter<void>();
  @Output() search = new EventEmitter<string>();
  @Output() orders = new EventEmitter<void>();
}
