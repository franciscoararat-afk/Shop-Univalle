import { describe, expect, it } from '@jest/globals';
import {
  CartItemEntity,
  InvalidCartError,
} from '../../domain/entities/cart-item.entity.js';
import { OrderEntity } from '../../domain/entities/order.entity.js';
import type { OrderRepository } from '../../domain/ports/order.repository.js';
import { OrderForbiddenError } from '../errors/order.errors.js';
import { UpdateOrderStatusUseCase } from './update-order-status.use-case.js';

describe('UpdateOrderStatusUseCase', () => {
  const buildOrder = (status: 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED' = 'PENDING_PAYMENT') =>
    new OrderEntity(
      'order-1',
      'UV-TEST1',
      'user-1',
      'AUTHENTICATED',
      [
        new CartItemEntity(
          'prod-1',
          'Camiseta UV',
          'Ropa',
          'Talla: M',
          '',
          45000,
          2,
          true,
          false,
        ),
      ],
      2,
      90000,
      0,
      5000,
      17100,
      112100,
      null,
      status,
      new Date(),
      'default-store',
      'Campus Meléndez',
    );

  it('transitions a pending order to CANCELLED and reports previousStatus', async () => {
    let stored = buildOrder('PENDING_PAYMENT');
    const repo: OrderRepository = {
      save: async (o) => o,
      findByUserId: async () => [stored],
      findById: async () => stored,
      updateStatus: async (_id, status) => {
        stored = stored.withStatus(status);
        return stored;
      },
    };

    const useCase = new UpdateOrderStatusUseCase(repo);
    const result = await useCase.execute('order-1', 'CANCELLED', 'user-1', 'ESTUDIANTE');

    expect(result.previousStatus).toBe('PENDING_PAYMENT');
    expect(result.order.status).toBe('CANCELLED');
  });

  it('prevents cancelling an already paid order', async () => {
    const stored = buildOrder('PAID');
    const repo: OrderRepository = {
      save: async (o) => o,
      findByUserId: async () => [stored],
      findById: async () => stored,
      updateStatus: async () => stored,
    };

    const useCase = new UpdateOrderStatusUseCase(repo);
    await expect(
      useCase.execute('order-1', 'CANCELLED', 'user-1', 'ESTUDIANTE'),
    ).rejects.toThrow(InvalidCartError);
  });

  it('blocks non-owners who are not administrators', async () => {
    const stored = buildOrder('PENDING_PAYMENT');
    const repo: OrderRepository = {
      save: async (o) => o,
      findByUserId: async () => [stored],
      findById: async () => stored,
      updateStatus: async () => stored,
    };

    const useCase = new UpdateOrderStatusUseCase(repo);
    await expect(
      useCase.execute('order-1', 'CANCELLED', 'other-user', 'ESTUDIANTE'),
    ).rejects.toThrow(OrderForbiddenError);
  });
});
