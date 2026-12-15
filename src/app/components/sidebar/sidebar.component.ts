import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NavigationItem, Section } from '../../models/navigation.models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  template: `
    @if (mobileOpen) { <button class="mobile-scrim" aria-label="Close navigation" (click)="close.emit()"></button> }
    <aside class="sidebar" [class.sidebar-open]="mobileOpen">
      <a class="brand" href="#" (click)="$event.preventDefault(); selected.emit('dashboard')">
        <span class="brand-mark">P</span><span class="brand-word">PET <b>PUJA</b><small>RESTAURANT OS</small></span>
      </a>
      <div class="nav-caption">WORKSPACE</div>
      <nav class="side-nav" aria-label="Main navigation">
        @for (item of items; track item.id; let last = $last) {
          @if (last) { <div class="nav-spacer"></div><div class="nav-caption nav-caption-bottom">PREFERENCES</div> }
          <button class="nav-item" [class.active]="activeSection === item.id" (click)="selected.emit(item.id)">
            <span class="nav-icon">{{ item.icon }}</span><span>{{ item.label }}</span>
            @if (item.id === 'orders' && pendingOrders > 0) { <span class="nav-count">{{ pendingOrders }}</span> }
          </button>
        }
      </nav>
      <div class="sidebar-bottom">
        <div class="support-card"><span class="support-spark">✦</span><b>Need a hand?</b><p>We’re always here for you.</p><a href="mailto:hello@petpuja.in">Get in touch <span>↗</span></a></div>
        <div class="user-profile"><div class="avatar avatar-burgundy">PS</div><div><b>Priya Sharma</b><small>Restaurant manager</small></div><span class="profile-more">···</span></div>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  @Input({ required: true }) items: NavigationItem[] = [];
  @Input({ required: true }) activeSection: Section = 'dashboard';
  @Input() pendingOrders = 0;
  @Input() mobileOpen = false;
  @Output() selected = new EventEmitter<NavigationItem['id']>();
  @Output() close = new EventEmitter<void>();
}
