import type {
  OrderEntity,
  OrderStatus,
} from '../../domain/entities/order.entity.js';
import type { OrderRepository } from '../../domain/ports/order.repository.js';
import {
  OrderForbiddenError,
  OrderNotFoundError,
} from '../errors/order.errors.js';

export interface UpdateOrderStatusResult {
  order: OrderEntity;
  previousStatus: OrderStatus;
}

export class UpdateOrderStatusUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(
    orderId: string,
    nextStatus: OrderStatus,
    requesterId: string,
    requesterRole?: string,
  ): Promise<UpdateOrderStatusResult> {
    const existing = await this.orderRepository.findById(orderId);
    if (!existing) {
      throw new OrderNotFoundError('Pedido no encontrado');
    }
    const isAdmin =
      requesterRole === 'ADMINISTRATIVO' || requesterRole === 'ADMINISTRADOR';
    if (existing.userId !== requesterId && !isAdmin) {
      throw new OrderForbiddenError(
        'No tienes permiso para actualizar este pedido',
      );
    }

    const transitioned = existing.withStatus(nextStatus);
    if (transitioned.status === existing.status) {
      return { order: existing, previousStatus: existing.status };
    }

    const saved = await this.orderRepository.updateStatus(
      orderId,
      transitioned.status,
    );
    if (!saved) {
      throw new OrderNotFoundError('Pedido no encontrado');
    }
    return { order: saved, previousStatus: existing.status };
  }
}
