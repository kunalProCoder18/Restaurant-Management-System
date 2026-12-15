import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { RestaurantStore } from './services/restaurant-store.service';

describe('App', () => {
  beforeEach(async () => {
    for (const key of ['petpuja-auth', 'petpuja-menu', 'petpuja-orders', 'petpuja-tables', 'petpuja-customers', 'petpuja-staff']) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    })
      .compileComponents();
  });

  it('should show the Pet Puja login screen', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Welcome back');
    expect(fixture.nativeElement.textContent).toContain('manager@petpuja.in');
  });

  it('should allow the demo manager to sign in', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.login();
    expect(app.authenticated()).toBe(true);
    expect(localStorage.getItem('petpuja-auth')).toBe('true');
  });

  it('should create and persist a menu item', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.openCreate('menu');
    app.form.patchValue({ name: 'Saffron Kheer', price: 180, category: 'Desserts' });
    app.saveRecord();

    expect(TestBed.inject(RestaurantStore).menu().some((item) => item.name === 'Saffron Kheer')).toBe(true);
    expect(localStorage.getItem('petpuja-menu')).toContain('Saffron Kheer');
    fixture.destroy();
  });

  it('should release a table when its order is completed', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const store = TestBed.inject(RestaurantStore);
    const order = store.orders().find((entry) => entry.id === 'PP-2841');

    expect(order).toBeDefined();
    if (order) app.updateOrderStatus(order, 'Completed');

    expect(store.orders().find((entry) => entry.id === 'PP-2841')?.status).toBe('Completed');
    expect(store.tables().find((table) => table.name === 'Table 04')?.status).toBe('Available');
    fixture.destroy();
  });
});
