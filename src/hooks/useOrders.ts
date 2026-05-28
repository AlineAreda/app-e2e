import { Order, CarConfiguration, OptionalFeature } from '@/store/configuratorStore';

const ORDERS_STORAGE_KEY = 'velo-orders-storage';

export interface DbOrder {
  id: string;
  order_number: string;
  color: string;
  wheel_type: string;
  optionals: string[] | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_cpf: string;
  customer_store?: string;
  payment_method: string;
  total_price: number;
  status: string;
  created_at: string;
  updated_at: string;
}

function generateOrderNumber(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'VLO-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function createLocalId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getStoredOrders(): DbOrder[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }

  try {
    const storedOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!storedOrders) {
      return [];
    }

    const parsedOrders = JSON.parse(storedOrders);
    return Array.isArray(parsedOrders) ? parsedOrders : [];
  } catch (error) {
    console.error('Error reading locally stored orders:', error);
    return [];
  }
}

function saveStoredOrders(orders: DbOrder[]): void {
  if (typeof localStorage === 'undefined') {
    return;
  }

  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

function createLocalDbOrder(
  orderNumber: string,
  orderData: CreateOrderData,
): DbOrder {
  const now = new Date().toISOString();

  return {
    id: createLocalId(),
    order_number: orderNumber,
    color: orderData.configuration.exteriorColor,
    wheel_type: orderData.configuration.wheelType,
    optionals: orderData.configuration.optionals,
    customer_name: `${orderData.customer.name} ${orderData.customer.surname}`,
    customer_email: orderData.customer.email,
    customer_phone: orderData.customer.phone,
    customer_cpf: orderData.customer.cpf,
    customer_store: orderData.customer.store,
    payment_method: orderData.paymentMethod,
    total_price: orderData.totalPrice,
    status: orderData.status,
    created_at: now,
    updated_at: now,
  };
}

function dbOrderToOrder(dbOrder: DbOrder): Order {
  const nameParts = dbOrder.customer_name.split(' ');
  const firstName = nameParts[0] || '';
  const surname = nameParts.slice(1).join(' ') || '';

  return {
    id: dbOrder.order_number,
    configuration: {
      exteriorColor: dbOrder.color as CarConfiguration['exteriorColor'],
      interiorColor: 'cream' as CarConfiguration['interiorColor'],
      wheelType: dbOrder.wheel_type as CarConfiguration['wheelType'],
      optionals: (dbOrder.optionals || []) as OptionalFeature[],
    },
    totalPrice: Number(dbOrder.total_price),
    customer: {
      name: firstName,
      surname: surname,
      email: dbOrder.customer_email,
      phone: dbOrder.customer_phone,
      cpf: dbOrder.customer_cpf,
      store: dbOrder.customer_store || '',
    },
    paymentMethod: dbOrder.payment_method as 'avista' | 'financiamento',
    status: dbOrder.status as 'APROVADO' | 'REPROVADO' | 'EM_ANALISE',
    createdAt: dbOrder.created_at,
  };
}

type CreateOrderData = {
  configuration: CarConfiguration;
  totalPrice: number;
  customer: {
    name: string;
    surname: string;
    email: string;
    phone: string;
    cpf: string;
    store: string;
  };
  paymentMethod: 'avista' | 'financiamento';
  status: 'APROVADO' | 'REPROVADO' | 'EM_ANALISE';
};

export async function createOrder(
  orderData: CreateOrderData,
): Promise<{ order: Order | null; error: string | null }> {
  const orderNumber = generateOrderNumber();
  const dbOrder = createLocalDbOrder(orderNumber, orderData);

  try {
    const orders = getStoredOrders();
    saveStoredOrders([...orders, dbOrder]);
  } catch (error) {
    console.error('Error creating order locally:', error);
    return { order: null, error: 'Não foi possível salvar o pedido neste navegador.' };
  }

  return { order: dbOrderToOrder(dbOrder), error: null };
}

export async function getOrderByNumber(orderNumber: string): Promise<{ order: Order | null; error: string | null }> {
  const normalizedOrderNumber = orderNumber.trim().toUpperCase();
  const dbOrder = getStoredOrders().find((order) => order.order_number === normalizedOrderNumber);

  if (!dbOrder) {
    return { order: null, error: null };
  }

  return { order: dbOrderToOrder(dbOrder), error: null };
}
