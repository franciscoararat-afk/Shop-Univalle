import type { OrderEntity } from '../../domain/entities/order.entity.js';
import type { OrderRepository } from '../../domain/ports/order.repository.js';
import {
  OrderForbiddenError,
  OrderNotFoundError,
} from '../errors/order.errors.js';

export class GetOrderUseCase {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(
    orderId: string,
    requesterId: string,
    requesterRole?: string,
  ): Promise<OrderEntity> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new OrderNotFoundError('Pedido no encontrado');
    }
    const isAdmin =
      requesterRole === 'ADMINISTRATIVO' || requesterRole === 'ADMINISTRADOR';
    if (order.userId !== requesterId && !isAdmin) {
      throw new OrderForbiddenError('No tienes permiso para consultar este pedido');
    }
    return order;
  }
}
