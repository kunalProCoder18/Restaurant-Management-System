export type OrderStatus = 'Pending' | 'Preparing' | 'Ready' | 'Served' | 'Completed' | 'Cancelled';
export type PaymentMethod = 'Cash' | 'UPI' | 'Card';
export type MenuCategory = 'Starters' | 'Main Course' | 'Indian Thali' | 'Chinese' | 'Fast Food' | 'Beverages' | 'Desserts';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  image: string;
  available: boolean;
}

export interface RestaurantOrder {
  id: string;
  customer: string;
  table: string;
  item: string;
  quantity: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  paymentMethod?: PaymentMethod;
}

export interface RestaurantTable {
  id: string;
  name: string;
  capacity: number;
  status: 'Available' | 'Occupied' | 'Reserved';
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  visits: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  phone: string;
  shift: string;
  available: boolean;
}
