import { Order, OrderValidation } from './order.models';

export function makeValidation(overrides: Partial<OrderValidation> = {}): OrderValidation {
  return {
    productCode: 'P001',
    productName: '1/35 二戰德軍 虎式戰車',
    unitPrice: 1200,
    quantity: 2,
    subtotal: 2400,
    shippingFee: 0,
    total: 2400,
    remainingStock: 300,
    remainingLimit: 3,
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '20261223000001',
    productCode: 'P002',
    productName: '1/72 二戰日本 零式艦上戰鬥機',
    unitPrice: 980,
    quantity: 1,
    subtotal: 980,
    shippingFee: 100,
    total: 1080,
    status: 'PENDING_PAYMENT',
    createdAt: '2026-12-23T05:09:06+00:00',
    ...overrides,
  };
}
