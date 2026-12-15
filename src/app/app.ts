import { AfterViewInit, Component, DestroyRef, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import type { Chart as ChartInstance, ChartConfiguration } from 'chart.js';
import { Customer, MenuCategory, MenuItem, OrderStatus, PaymentMethod, RestaurantOrder, RestaurantTable, StaffMember } from './models/restaurant.models';
import { NavigationItem, Section } from './models/navigation.models';
import { RestaurantStore } from './services/restaurant-store.service';
import { NavbarComponent } from './components/navbar/navbar.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
type ModalKind = 'menu' | 'order' | 'customer' | 'staff';

@Component({
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe, NgClass, SidebarComponent, NavbarComponent],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements AfterViewInit {
  @ViewChild('revenueChart') private revenueCanvas?: ElementRef<HTMLCanvasElement>;

  private readonly store = inject(RestaurantStore);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private chart?: ChartInstance;

  readonly authenticated = signal(localStorage.getItem('petpuja-auth') === 'true' || sessionStorage.getItem('petpuja-auth') === 'true');
  readonly activeSection = signal<Section>('dashboard');
  readonly mobileNavOpen = signal(false);
  readonly modalKind = signal<ModalKind | null>(null);
  readonly editingId = signal<string | null>(null);
  readonly historyCustomer = signal<Customer | null>(null);
  readonly loginError = signal('');
  readonly query = signal('');
  readonly orderFilter = signal('All');
  readonly orderSort = signal<'newest' | 'oldest'>('newest');
  readonly reportPeriod = signal<'Daily' | 'Weekly' | 'Monthly'>('Monthly');
  readonly selectedBillId = signal('');
  readonly discount = signal(0);
  readonly paymentMethod = signal<PaymentMethod>('UPI');
  readonly toast = signal('');
  readonly today = new Date();
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly navItems: NavigationItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '◫' },
    { id: 'menu', label: 'Menu', icon: '▤' },
    { id: 'orders', label: 'Orders', icon: '◷' },
    { id: 'tables', label: 'Tables', icon: '▦' },
    { id: 'customers', label: 'Customers', icon: '♙' },
    { id: 'staff', label: 'Staff', icon: '♧' },
    { id: 'billing', label: 'Billing', icon: '▧' },
    { id: 'reports', label: 'Reports', icon: '⌁' },
    { id: 'settings', label: 'Settings', icon: '⚙' },
    { id: 'logout', label: 'Log out', icon: '↪' },
  ];
  readonly categories: MenuCategory[] = ['Starters', 'Main Course', 'Indian Thali', 'Chinese', 'Fast Food', 'Beverages', 'Desserts'];
  readonly orderStatuses: OrderStatus[] = ['Pending', 'Preparing', 'Ready', 'Served', 'Completed', 'Cancelled'];

  readonly menu = this.store.menu;
  readonly orders = this.store.orders;
  readonly tables = this.store.tables;
  readonly customers = this.store.customers;
  readonly staff = this.store.staff;
  readonly visibleMenu = computed(() => {
    const search = this.query().toLowerCase().trim();
    return this.menu().filter((item) => `${item.name} ${item.category}`.toLowerCase().includes(search));
  });
  readonly visibleOrders = computed(() => {
    const search = this.query().toLowerCase().trim();
    const filter = this.orderFilter();
    return this.orders().filter((order) => {
      const matchesSearch = `${order.id} ${order.customer} ${order.table} ${order.item}`.toLowerCase().includes(search);
      return matchesSearch && (filter === 'All' || order.status === filter);
    }).sort((a, b) => this.orderSort() === 'newest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt));
  });
  readonly visibleCustomers = computed(() => {
    const search = this.query().toLowerCase().trim();
    return this.customers().filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(search));
  });
  readonly visibleStaff = computed(() => {
    const search = this.query().toLowerCase().trim();
    return this.staff().filter((member) => `${member.name} ${member.role}`.toLowerCase().includes(search));
  });
  readonly revenue = computed(() => this.orders().filter((order) => order.status !== 'Cancelled').reduce((sum, order) => sum + order.total, 0));
  readonly todaysOrders = computed(() => this.orders().filter((order) => this.isToday(order.createdAt)));
  readonly todaySales = computed(() => this.todaysOrders().filter((order) => order.status !== 'Cancelled').reduce((sum, order) => sum + order.total, 0));
  readonly pendingOrders = computed(() => this.orders().filter((order) => order.status === 'Pending' || order.status === 'Preparing').length);
  readonly completedOrders = computed(() => this.orders().filter((order) => order.status === 'Completed').length);
  readonly occupiedTables = computed(() => this.tables().filter((table) => table.status === 'Occupied').length);
  readonly monthlySales = computed(() => this.orders().filter((order) => {
    const date = new Date(order.createdAt);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear() && order.status !== 'Cancelled';
  }).reduce((sum, order) => sum + order.total, 0));
  readonly reportRevenue = computed(() => this.orders().filter((order) => {
    if (order.status === 'Cancelled') return false;
    const date = new Date(order.createdAt);
    const now = new Date();
    if (this.reportPeriod() === 'Daily') return date.toDateString() === now.toDateString();
    if (this.reportPeriod() === 'Weekly') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      return date >= start && date <= now;
    }
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).reduce((sum, order) => sum + order.total, 0));
  readonly availableMenuItems = computed(() => this.menu().filter((item) => item.available).length);
  readonly completedPaymentsToday = computed(() => this.todaysOrders().filter((order) => order.status === 'Completed').reduce((sum, order) => sum + order.total, 0));
  readonly completedPaymentsCount = computed(() => this.todaysOrders().filter((order) => order.status === 'Completed').length);
  readonly averageOrderValue = computed(() => {
    const activeOrders = this.orders().filter((order) => order.status !== 'Cancelled');
    return activeOrders.length ? this.revenue() / activeOrders.length : 0;
  });
  readonly fulfillmentRate = computed(() => this.orders().length ? this.completedOrders() / this.orders().length * 100 : 0);
  readonly returningCustomers = computed(() => this.customers().filter((customer) => customer.visits > 1).length);
  readonly popularItems = computed(() => {
    const quantities = new Map<string, number>();
    this.orders().filter((order) => order.status !== 'Cancelled').forEach((order) => quantities.set(order.item, (quantities.get(order.item) ?? 0) + order.quantity));
    return [...quantities.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  });
  readonly selectedBill = computed(() => this.orders().find((order) => order.id === this.selectedBillId()) ?? null);
  readonly orderTables = computed(() => {
    const currentTable = this.orders().find((order) => order.id === this.editingId())?.table;
    return this.tables().filter((table) => table.status === 'Available' || table.name === currentTable);
  });
  readonly billSubtotal = computed(() => this.selectedBill()?.total ?? 0);
  readonly billDiscountAmount = computed(() => Math.max(0, Math.min(this.billSubtotal(), this.discount())));
  readonly billTax = computed(() => (this.billSubtotal() - this.billDiscountAmount()) * 0.05);
  readonly billTotal = computed(() => this.billSubtotal() - this.billDiscountAmount() + this.billTax());

  readonly loginForm = this.fb.nonNullable.group({
    email: ['manager@petpuja.in', [Validators.required, Validators.email]],
    password: ['petpuja', Validators.required],
    remember: [true],
  });
  readonly form = this.fb.group({
    name: [''],
    price: [0],
    category: ['Starters'],
    description: [''],
    image: [''],
    available: [true],
    customer: [''],
    table: ['Takeaway'],
    item: [''],
    quantity: [1],
    role: ['Server'],
    phone: [''],
    email: ['', Validators.email],
    visits: [0],
    shift: ['09:00 – 17:00'],
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const candidate = params.get('view');
      if (candidate && this.isSection(candidate)) this.activeSection.set(candidate);
    });
    effect(() => {
      const section = this.activeSection();
      this.menu();
      this.orders();
      if (section === 'dashboard' && this.revenueCanvas) this.renderChart();
    });
    this.destroyRef.onDestroy(() => {
      this.chart?.destroy();
      if (this.toastTimer) clearTimeout(this.toastTimer);
    });
  }

  ngAfterViewInit(): void {
    if (this.activeSection() === 'dashboard') this.renderChart();
  }

  navigate(section: NavigationItem['id']): void {
    if (section === 'logout') {
      localStorage.removeItem('petpuja-auth');
      sessionStorage.removeItem('petpuja-auth');
      this.authenticated.set(false);
      this.showToast('You have been logged out.');
      return;
    }
    this.activeSection.set(section);
    this.mobileNavOpen.set(false);
    this.query.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParams: { view: section }, queryParamsHandling: 'merge' });
    if (section === 'dashboard') setTimeout(() => this.renderChart(), 0);
  }

  login(): void {
    this.loginError.set('');
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    if (this.loginForm.controls.email.value.toLowerCase() !== 'manager@petpuja.in' || this.loginForm.controls.password.value !== 'petpuja') {
      this.loginError.set('That email and password do not match the demo account.');
      return;
    }
    this.authenticated.set(true);
    if (this.loginForm.controls.remember.value) {
      localStorage.setItem('petpuja-auth', 'true');
      sessionStorage.removeItem('petpuja-auth');
    } else {
      localStorage.removeItem('petpuja-auth');
      sessionStorage.setItem('petpuja-auth', 'true');
    }
    setTimeout(() => this.renderChart(), 0);
  }

  openCreate(kind: ModalKind): void {
    this.editingId.set(null);
    this.form.reset({
      name: '', price: 0, category: 'Starters', description: '', image: '', available: true,
      customer: this.customers()[0]?.name ?? '', table: 'Takeaway',
      item: this.menu().find((item) => item.available)?.name ?? '', quantity: 1,
      role: 'Server', phone: '', email: '', visits: 0, shift: '09:00 – 17:00',
    });
    this.configureForm(kind);
    this.modalKind.set(kind);
  }

  openEdit(kind: ModalKind, id: string): void {
    this.editingId.set(id);
    this.configureForm(kind);
    const record = kind === 'menu'
      ? this.menu().find((item) => item.id === id)
      : kind === 'customer'
        ? this.customers().find((item) => item.id === id)
        : kind === 'staff'
          ? this.staff().find((item) => item.id === id)
          : this.orders().find((item) => item.id === id);
    if (record) this.form.patchValue(record as Partial<typeof this.form.value>);
    this.modalKind.set(kind);
  }

  saveRecord(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const id = this.editingId();
    const previousOrder = id ? this.orders().find((entry) => entry.id === id) : undefined;
    const key = id ?? `${this.modalKind()?.slice(0, 1).toUpperCase()}-${Date.now().toString().slice(-6)}`;
    switch (this.modalKind()) {
      case 'menu': {
        const item: MenuItem = {
          id: key,
          name: value.name ?? '',
          category: (value.category ?? 'Starters') as MenuCategory,
          price: Number(value.price),
          description: value.description ?? '',
          image: value.image || this.menu()[0]?.image || '',
          available: Boolean(value.available),
        };
        this.store.saveMenu(id ? this.menu().map((entry) => entry.id === id ? item : entry) : [item, ...this.menu()]);
        break;
      }
      case 'order': {
        const selectedItem = this.menu().find((item) => item.name === value.item);
        const quantity = Number(value.quantity);
        const order: RestaurantOrder = {
          id: id ?? `PP-${Date.now().toString().slice(-5)}`,
          customer: value.customer ?? 'Walk-in',
          table: value.table ?? 'Takeaway',
          item: value.item ?? 'Menu item',
          quantity,
          total: (selectedItem?.price ?? 0) * quantity,
          status: 'Pending',
          createdAt: new Date().toISOString(),
        };
        this.store.saveOrders(id ? this.orders().map((entry) => entry.id === id ? { ...order, status: entry.status, createdAt: entry.createdAt, paymentMethod: entry.paymentMethod } : entry) : [order, ...this.orders()]);
        if (previousOrder && previousOrder.table !== order.table) this.syncTableStatus(previousOrder.table);
        this.syncTableStatus(order.table);
        if (!id && value.customer !== 'Walk-in') {
          const customer = this.customers().find((entry) => entry.name === value.customer);
          if (customer) this.store.saveCustomers(this.customers().map((entry) => entry.id === customer.id ? { ...entry, visits: entry.visits + 1 } : entry));
        }
        break;
      }
      case 'customer': {
        const customer: Customer = {
          id: key,
          name: value.name ?? '',
          phone: value.phone ?? '',
          email: value.email ?? '',
          visits: Number(value.visits),
        };
        this.store.saveCustomers(id ? this.customers().map((entry) => entry.id === id ? customer : entry) : [customer, ...this.customers()]);
        break;
      }
      case 'staff': {
        const member: StaffMember = {
          id: key,
          name: value.name ?? '',
          role: value.role ?? 'Server',
          phone: value.phone ?? '',
          shift: value.shift ?? '',
          available: Boolean(value.available),
        };
        this.store.saveStaff(id ? this.staff().map((entry) => entry.id === id ? member : entry) : [member, ...this.staff()]);
        break;
      }
    }
    this.closeModal();
    this.showToast(id ? 'Changes saved successfully.' : 'Added successfully.');
  }

  deleteRecord(kind: 'menu' | 'customer' | 'staff', id: string): void {
    const confirmed = window.confirm('Are you sure you want to delete this record? This action cannot be undone.');
    if (!confirmed) return;
    if (kind === 'menu') this.store.saveMenu(this.menu().filter((item) => item.id !== id));
    if (kind === 'customer') this.store.saveCustomers(this.customers().filter((item) => item.id !== id));
    if (kind === 'staff') this.store.saveStaff(this.staff().filter((item) => item.id !== id));
    this.showToast('Record deleted.');
  }

  viewCustomerHistory(customer: Customer): void {
    this.historyCustomer.set(customer);
  }

  closeCustomerHistory(): void {
    this.historyCustomer.set(null);
  }

  customerOrders(customerName: string): RestaurantOrder[] {
    return this.orders().filter((order) => order.customer === customerName).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  customerSpend(customerName: string): number {
    return this.customerOrders(customerName).filter((order) => order.status !== 'Cancelled').reduce((sum, order) => sum + order.total, 0);
  }

  updateOrderStatus(order: RestaurantOrder, status: string): void {
    const nextStatus = status as OrderStatus;
    this.store.saveOrders(this.orders().map((entry) => entry.id === order.id ? { ...entry, status: nextStatus } : entry));
    this.syncTableStatus(order.table);
    this.showToast(`Order ${order.id} marked ${nextStatus.toLowerCase()}.`);
  }

  cancelOrder(order: RestaurantOrder): void {
    if (!window.confirm(`Cancel order ${order.id}?`)) return;
    this.updateOrderStatus(order, 'Cancelled');
  }

  toggleMenuAvailability(item: MenuItem): void {
    this.store.saveMenu(this.menu().map((entry) => entry.id === item.id ? { ...entry, available: !entry.available } : entry));
    this.showToast(`${item.name} is now ${item.available ? 'unavailable' : 'available'}.`);
  }

  toggleTable(table: RestaurantTable): void {
    const nextStatus: RestaurantTable['status'] = table.status === 'Available' ? 'Reserved' : 'Available';
    this.store.saveTables(this.tables().map((entry) => entry.id === table.id ? { ...entry, status: nextStatus } : entry));
    this.showToast(`${table.name} is ${nextStatus.toLowerCase()}.`);
  }

  adjustTableCapacity(table: RestaurantTable, change: number): void {
    const capacity = Math.max(2, Math.min(12, table.capacity + change));
    this.store.saveTables(this.tables().map((entry) => entry.id === table.id ? { ...entry, capacity } : entry));
  }

  tableCount(status: RestaurantTable['status']): number {
    return this.tables().filter((table) => table.status === status).length;
  }

  completedForStatus(status: OrderStatus): number {
    return this.orders().filter((order) => order.status === status).length;
  }

  statusPercent(status: OrderStatus): number {
    return this.orders().length ? this.completedForStatus(status) / this.orders().length * 100 : 0;
  }

  lastOrderDate(customerName: string): string | null {
    return this.orders().find((order) => order.customer === customerName)?.createdAt ?? null;
  }

  staffInitials(name: string): string {
    return name.split(' ').map((part) => part[0] ?? '').join('');
  }

  menuEmoji(category: MenuCategory): string {
    const illustrations: Record<MenuCategory, string> = {
      Starters: '🥘',
      'Main Course': '🍛',
      'Indian Thali': '🍱',
      Chinese: '🍜',
      'Fast Food': '🍔',
      Beverages: '🥭',
      Desserts: '🍮',
    };
    return illustrations[category];
  }

  popularPercent(quantity: number): number {
    return Math.round(quantity / (this.orders().length || 1) * 100);
  }

  readonly availableMenuItemsList = computed(() => this.menu().filter((item) => item.available));

  toggleStaffAvailability(member: StaffMember): void {
    this.store.saveStaff(this.staff().map((entry) => entry.id === member.id ? { ...entry, available: !entry.available } : entry));
    this.showToast(`${member.name}'s availability updated.`);
  }

  setBill(orderId: string): void {
    this.selectedBillId.set(orderId);
    this.discount.set(0);
  }

  setDiscount(value: string): void {
    this.discount.set(Math.max(0, Number(value) || 0));
  }

  completePayment(): void {
    const order = this.selectedBill();
    if (!order) {
      this.showToast('Choose an order before generating a bill.');
      return;
    }
    this.store.saveOrders(this.orders().map((entry) =>
      entry.id === order.id ? { ...entry, status: 'Completed', paymentMethod: this.paymentMethod() } : entry,
    ));
    this.syncTableStatus(order.table);
    this.showToast(`Payment of ${this.money(this.billTotal())} recorded.`);
  }

  printInvoice(): void {
    if (!this.selectedBill()) {
      this.showToast('Choose an order before printing an invoice.');
      return;
    }
    window.print();
  }

  printReport(): void {
    window.print();
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.showToast('Please choose an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.form.patchValue({ image: String(reader.result) });
    reader.onerror = () => this.showToast('The selected image could not be read.');
    reader.readAsDataURL(file);
  }

  closeModal(): void {
    this.modalKind.set(null);
    this.editingId.set(null);
  }

  showToast(message: string): void {
    this.toast.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 3000);
  }

  money(amount: number): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  }

  isToday(date: string): boolean {
    return new Date(date).toDateString() === new Date().toDateString();
  }

  statusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  private isSection(value: string): value is Section {
    return ['dashboard', 'menu', 'orders', 'tables', 'customers', 'staff', 'billing', 'reports', 'settings'].includes(value);
  }

  private configureForm(kind: ModalKind): void {
    const controls = this.form.controls;
    for (const control of Object.values(controls)) control.clearValidators();
    controls.name.setValidators(kind === 'menu' || kind === 'customer' || kind === 'staff' ? Validators.required : null);
    controls.price.setValidators(kind === 'menu' ? [Validators.required, Validators.min(1)] : null);
    controls.category.setValidators(kind === 'menu' ? Validators.required : null);
    controls.customer.setValidators(kind === 'order' ? Validators.required : null);
    controls.item.setValidators(kind === 'order' ? Validators.required : null);
    controls.quantity.setValidators(kind === 'order' ? [Validators.required, Validators.min(1)] : null);
    controls.role.setValidators(kind === 'staff' ? Validators.required : null);
    controls.phone.setValidators(kind === 'customer' || kind === 'staff' ? Validators.required : null);
    controls.email.setValidators(Validators.email);
    for (const control of Object.values(controls)) control.updateValueAndValidity({ emitEvent: false });
  }

  private syncTableStatus(tableName: string): void {
    if (tableName === 'Takeaway') return;
    const table = this.tables().find((entry) => entry.name === tableName);
    if (!table) return;
    const hasActiveOrder = this.orders().some((order) =>
      order.table === tableName && ['Pending', 'Preparing', 'Ready', 'Served'].includes(order.status),
    );
    const status: RestaurantTable['status'] = hasActiveOrder ? 'Occupied' : 'Available';
    if (table.status !== status) this.store.saveTables(this.tables().map((entry) => entry.id === table.id ? { ...entry, status } : entry));
  }

  private async renderChart(): Promise<void> {
    const canvas = this.revenueCanvas?.nativeElement;
    if (!canvas) return;
    const { Chart, registerables } = await import('chart.js');
    if (!canvas.isConnected || this.activeSection() !== 'dashboard') return;
    Chart.register(...registerables);
    this.chart?.destroy();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - index));
      return date;
    });
    const labels = months.map((date) => date.toLocaleDateString('en-IN', { month: 'short' }));
    const values = months.map((date) => {
      return this.orders().filter((order) => {
        const orderDate = new Date(order.createdAt);
        return orderDate.getMonth() === date.getMonth() && orderDate.getFullYear() === date.getFullYear() && order.status !== 'Cancelled';
      })
        .reduce((sum, order) => sum + order.total, 0);
    });
    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: months.map((date) => date.getMonth() === new Date().getMonth() ? '#651e2d' : '#e8c8bd'),
          borderRadius: 8,
          borderSkipped: false,
          barThickness: 26,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => this.money(Number(context.raw)) } } },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: '#9b928c', font: { family: 'DM Sans' } } },
          y: { beginAtZero: true, border: { display: false, dash: [4, 5] }, grid: { color: '#eee8e2' }, ticks: { color: '#9b928c', callback: (value) => `₹${Number(value) >= 1000 ? `${Number(value) / 1000}k` : value}` } },
        },
      },
    };
    this.chart = new Chart(canvas, config);
  }
}
