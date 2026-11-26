import {
  CartItemEntity,
  InvalidCartError,
} from './cart-item.entity.js';
import type { CartEntity } from './cart.entity.js';

export type CheckoutMode = 'AUTHENTICATED' | 'GUEST';
export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED';

export class OrderEntity {
  constructor(
    public readonly id: string | null,
    public readonly orderNumber: string,
    public readonly userId: string,
    public readonly checkoutMode: CheckoutMode,
    public readonly items: CartItemEntity[],
    public readonly totalItems: number,
    public readonly subtotal: number,
    public readonly discountAmount: number,
    public readonly estimatedShipping: number,
    public readonly taxes: number,
    public readonly totalFinal: number,
    public readonly promoCode: string | null,
    public readonly status: OrderStatus,
    public readonly createdAt: Date,
    public readonly storeProfileId: string = 'default-store',
    public readonly deliveryAddress: string = '',
  ) {}

  static createFromCart(
    cart: CartEntity,
    checkoutMode: CheckoutMode = 'AUTHENTICATED',
    deliveryAddress = '',
  ): OrderEntity {
    const selectedItems = cart.items.filter((item) => item.selected);
    if (selectedItems.length === 0) {
      throw new InvalidCartError(
        'Debes seleccionar al menos un producto para procesar el pedido',
      );
    }

    const summary = cart.getSummary();
    const orderNumber = `UV-${Date.now().toString(36).toUpperCase()}`;

    return new OrderEntity(
      null,
      orderNumber,
      cart.userId,
      checkoutMode,
      selectedItems,
      summary.totalItems,
      summary.subtotal,
      summary.discountAmount,
      summary.estimatedShipping,
      summary.taxes,
      summary.totalFinal,
      summary.promoCode,
      'PENDING_PAYMENT',
      new Date(),
      cart.storeProfileId,
      deliveryAddress,
    );
  }

  withStatus(nextStatus: OrderStatus): OrderEntity {
    if (
      nextStatus !== 'PENDING_PAYMENT' &&
      nextStatus !== 'PAID' &&
      nextStatus !== 'CANCELLED'
    ) {
      throw new InvalidCartError('El estado de orden indicado no es válido');
    }
    if (this.status === nextStatus) {
      return this;
    }
    if (this.status === 'CANCELLED') {
      throw new InvalidCartError(
        'No se puede modificar el estado de un pedido cancelado',
      );
    }
    if (this.status === 'PAID' && nextStatus !== 'PAID') {
      throw new InvalidCartError(
        'No se puede cancelar un pedido que ya fue pagado',
      );
    }
    return new OrderEntity(
      this.id,
      this.orderNumber,
      this.userId,
      this.checkoutMode,
      this.items,
      this.totalItems,
      this.subtotal,
      this.discountAmount,
      this.estimatedShipping,
      this.taxes,
      this.totalFinal,
      this.promoCode,
      nextStatus,
      this.createdAt,
      this.storeProfileId,
      this.deliveryAddress,
    );
  }
}
