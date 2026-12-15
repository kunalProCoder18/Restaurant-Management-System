import { Injectable, signal } from '@angular/core';
import {
  Customer,
  MenuItem,
  RestaurantOrder,
  RestaurantTable,
  StaffMember,
} from '../models/restaurant.models';

const today = new Date();
const dateOffset = (days: number): string => {
  const date = new Date(today);
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const initialMenu: MenuItem[] = [
  { id: 'M-101', name: 'Paneer Tikka', category: 'Starters', price: 280, description: 'Smoky tandoor-grilled cottage cheese with mint chutney.', image: '', available: true },
  { id: 'M-102', name: 'Butter Chicken', category: 'Main Course', price: 420, description: 'Our signature creamy tomato curry, slow-cooked with spices.', image: '', available: true },
  { id: 'M-103', name: 'Royal Veg Thali', category: 'Indian Thali', price: 360, description: 'A generous spread of seasonal Indian favourites.', image: '', available: true },
  { id: 'M-104', name: 'Hakka Noodles', category: 'Chinese', price: 240, description: 'Wok-tossed noodles with crisp vegetables and soy.', image: '', available: true },
  { id: 'M-105', name: 'Classic Veg Burger', category: 'Fast Food', price: 190, description: 'House-made patty, lettuce and our special sauce.', image: '', available: true },
  { id: 'M-106', name: 'Mango Lassi', category: 'Beverages', price: 120, description: 'Chilled Alphonso mango blended with creamy yoghurt.', image: '', available: true },
  { id: 'M-107', name: 'Gulab Jamun', category: 'Desserts', price: 140, description: 'Warm khoya dumplings soaked in fragrant sugar syrup.', image: '', available: true },
  { id: 'M-108', name: 'Crispy Corn', category: 'Starters', price: 220, description: 'Crunchy sweet corn tossed with chilli and fresh herbs.', image: '', available: false },
];

const initialOrders: RestaurantOrder[] = [
  { id: 'PP-2841', customer: 'Aarav Mehta', table: 'Table 04', item: 'Butter Chicken', quantity: 2, total: 840, status: 'Preparing', createdAt: dateOffset(0) },
  { id: 'PP-2840', customer: 'Isha Kapoor', table: 'Table 02', item: 'Paneer Tikka', quantity: 1, total: 280, status: 'Ready', createdAt: dateOffset(0) },
  { id: 'PP-2839', customer: 'Rohan Shah', table: 'Takeaway', item: 'Royal Veg Thali', quantity: 2, total: 720, status: 'Completed', createdAt: dateOffset(0) },
  { id: 'PP-2838', customer: 'Ananya Rao', table: 'Table 07', item: 'Hakka Noodles', quantity: 2, total: 480, status: 'Served', createdAt: dateOffset(0) },
  { id: 'PP-2837', customer: 'Kabir Singh', table: 'Table 01', item: 'Classic Veg Burger', quantity: 1, total: 190, status: 'Pending', createdAt: dateOffset(1) },
  { id: 'PP-2836', customer: 'Meera Joshi', table: 'Table 03', item: 'Gulab Jamun', quantity: 3, total: 420, status: 'Completed', createdAt: dateOffset(2) },
  { id: 'PP-2835', customer: 'Vikram Patel', table: 'Table 06', item: 'Paneer Tikka', quantity: 2, total: 560, status: 'Completed', createdAt: dateOffset(3) },
  { id: 'PP-2834', customer: 'Tara Nair', table: 'Takeaway', item: 'Mango Lassi', quantity: 2, total: 240, status: 'Completed', createdAt: dateOffset(5) },
  { id: 'PP-2829', customer: 'Aarav Mehta', table: 'Table 05', item: 'Butter Chicken', quantity: 1, total: 420, status: 'Completed', createdAt: dateOffset(18) },
  { id: 'PP-2798', customer: 'Isha Kapoor', table: 'Takeaway', item: 'Royal Veg Thali', quantity: 2, total: 720, status: 'Completed', createdAt: dateOffset(48) },
  { id: 'PP-2764', customer: 'Rohan Shah', table: 'Table 08', item: 'Hakka Noodles', quantity: 2, total: 480, status: 'Completed', createdAt: dateOffset(78) },
  { id: 'PP-2710', customer: 'Ananya Rao', table: 'Takeaway', item: 'Paneer Tikka', quantity: 3, total: 840, status: 'Completed', createdAt: dateOffset(108) },
  { id: 'PP-2662', customer: 'Meera Joshi', table: 'Table 10', item: 'Royal Veg Thali', quantity: 1, total: 360, status: 'Completed', createdAt: dateOffset(138) },
  { id: 'PP-2601', customer: 'Kabir Singh', table: 'Takeaway', item: 'Butter Chicken', quantity: 2, total: 840, status: 'Completed', createdAt: dateOffset(168) },
];

const initialCustomers: Customer[] = [
  { id: 'C-201', name: 'Aarav Mehta', phone: '+91 98765 43210', email: 'aarav@example.com', visits: 12 },
  { id: 'C-202', name: 'Isha Kapoor', phone: '+91 98765 43211', email: 'isha@example.com', visits: 8 },
  { id: 'C-203', name: 'Rohan Shah', phone: '+91 98765 43212', email: 'rohan@example.com', visits: 6 },
  { id: 'C-204', name: 'Ananya Rao', phone: '+91 98765 43213', email: 'ananya@example.com', visits: 4 },
];

const initialTables: RestaurantTable[] = Array.from({ length: 12 }, (_, index) => ({
  id: `T-${index + 1}`,
  name: `Table ${String(index + 1).padStart(2, '0')}`,
  capacity: index % 4 === 0 ? 6 : index % 3 === 0 ? 2 : 4,
  status: ([1, 3, 6].includes(index) ? 'Occupied' : [10].includes(index) ? 'Reserved' : 'Available') as RestaurantTable['status'],
}));

const initialStaff: StaffMember[] = [
  { id: 'S-301', name: 'Priya Sharma', role: 'Restaurant Manager', phone: '+91 98200 12345', shift: '09:00 – 17:00', available: true },
  { id: 'S-302', name: 'Dev Patel', role: 'Head Chef', phone: '+91 98200 12346', shift: '10:00 – 18:00', available: true },
  { id: 'S-303', name: 'Nisha Verma', role: 'Server', phone: '+91 98200 12347', shift: '12:00 – 20:00', available: false },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) as T : fallback;
  } catch (error) {
    console.error(`Unable to load ${key} from local storage`, error);
    return fallback;
  }
}

@Injectable({ providedIn: 'root' })
export class RestaurantStore {
  readonly menu = signal<MenuItem[]>(readStorage('petpuja-menu', initialMenu));
  readonly orders = signal<RestaurantOrder[]>(readStorage('petpuja-orders', initialOrders));
  readonly tables = signal<RestaurantTable[]>(readStorage('petpuja-tables', initialTables));
  readonly customers = signal<Customer[]>(readStorage('petpuja-customers', initialCustomers));
  readonly staff = signal<StaffMember[]>(readStorage('petpuja-staff', initialStaff));

  saveMenu(items: MenuItem[]): void {
    this.menu.set(items);
    this.persist('petpuja-menu', items);
  }

  saveOrders(items: RestaurantOrder[]): void {
    this.orders.set(items);
    this.persist('petpuja-orders', items);
  }

  saveTables(items: RestaurantTable[]): void {
    this.tables.set(items);
    this.persist('petpuja-tables', items);
  }

  saveCustomers(items: Customer[]): void {
    this.customers.set(items);
    this.persist('petpuja-customers', items);
  }

  saveStaff(items: StaffMember[]): void {
    this.staff.set(items);
    this.persist('petpuja-staff', items);
  }

  private persist(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Unable to persist ${key}`, error);
    }
  }
}
