export type Section = 'dashboard' | 'menu' | 'orders' | 'tables' | 'customers' | 'staff' | 'billing' | 'reports' | 'settings';

export interface NavigationItem {
  id: Section | 'logout';
  label: string;
  icon: string;
}
