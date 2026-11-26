import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Headers,
  HttpException,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Controller('api')
export class OrdersController {
  private readonly ordersServiceUrl: string;
  private readonly userServiceUrl: string;
  private readonly catalogServiceUrl: string;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {
    this.ordersServiceUrl =
      this.config.get<string>('ORDERS_SERVICE_URL') ?? 'http://localhost:3004';
    this.userServiceUrl =
      this.config.get<string>('USER_SERVICE_URL') ?? 'http://localhost:3003';
    this.catalogServiceUrl =
      this.config.get<string>('CATALOG_SERVICE_URL') ?? 'http://localhost:3002';
  }

  @Get('cart')
  async getCart(
    @Query('userId') userId = 'default-user',
    @Query('storeProfileId') storeProfileId = 'default-store',
    @Query('shippingCost') shippingCost = '8000',
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const profile = await this.getStoreProfile(storeProfileId);
      const parsedShipping = Number(shippingCost);
      const effectiveShipping =
        Number.isFinite(parsedShipping) && parsedShipping >= 0
          ? Math.round(parsedShipping)
          : profile.shippingCost;
      const response = await firstValueFrom(
        this.http.get(`${this.ordersServiceUrl}/cart`, {
          params: {
            userId,
            storeProfileId: profile.id,
            shippingCost: effectiveShipping,
          },
          headers: authorization ? { authorization } : undefined,
        }),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Post('cart/items')
  async addCartItem(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const input = this.asRecord(body);
      const profile = await this.getStoreProfile(this.readString(input.storeProfileId, 'storeProfileId'));
      const item = await this.getProductForStore(input.item, profile.id);
      const customShipping = Number(input.shippingCost);
      const effectiveShipping =
        Number.isFinite(customShipping) && customShipping >= 0
          ? Math.round(customShipping)
          : profile.shippingCost;

      // Validate cumulative quantity in cart against live product stock
      const userId =
        typeof input.userId === 'string' && input.userId.trim()
          ? input.userId.trim()
          : 'default-user';
      const existingQty = await this.getExistingCartQuantity(
        userId,
        profile.id,
        item.productId,
        effectiveShipping,
        authorization,
      );
      if (existingQty + item.quantity > item.availableStock) {
        throw new BadRequestException(
          `Solo hay ${item.availableStock} unidad(es) disponible(s) de "${item.name}" en inventario (ya tienes ${existingQty} en tu carrito).`,
        );
      }

      const { availableStock: _stock, ...cleanItem } = item;
      const response = await firstValueFrom(
        this.http.post(`${this.ordersServiceUrl}/cart/items`, {
          ...input,
          item: cleanItem,
          storeProfileId: profile.id,
          shippingCost: effectiveShipping,
        }, {
          headers: authorization ? { authorization } : undefined,
        }),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Patch('cart/items/:productId')
  async updateCartItem(
    @Param('productId') productId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const input = this.asRecord(body);
      const profileId = this.readString(input.storeProfileId, 'storeProfileId');
      const profile = await this.getStoreProfile(profileId);
      const customShipping = Number(input.shippingCost);
      const effectiveShipping =
        Number.isFinite(customShipping) && customShipping >= 0
          ? Math.round(customShipping)
          : profile.shippingCost;

      // Enforce live catalog stock limit when updating quantity in cart
      if (input.quantity !== undefined) {
        const requestedQty = Number(input.quantity);
        if (!Number.isSafeInteger(requestedQty) || requestedQty < 1) {
          throw new BadRequestException('La cantidad debe ser un entero mayor o igual a 1');
        }
        const liveProduct = await this.fetchCatalogProduct(productId);
        if (liveProduct && requestedQty > liveProduct.stock) {
          throw new BadRequestException(
            `No puedes agregar más unidades: solo hay ${liveProduct.stock} disponible(s) de "${liveProduct.name}" en inventario.`,
          );
        }
      }

      const response = await firstValueFrom(
        this.http.patch(
          `${this.ordersServiceUrl}/cart/items/${encodeURIComponent(productId)}`,
          {
            ...input,
            storeProfileId: profile.id,
            shippingCost: effectiveShipping,
          },
          { headers: authorization ? { authorization } : undefined },
        ),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Delete('cart/items/:productId')
  async removeCartItem(
    @Param('productId') productId: string,
    @Query('userId') userId = 'default-user',
    @Query('storeProfileId') storeProfileId = 'default-store',
    @Query('shippingCost') shippingCost = '8000',
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const response = await firstValueFrom(
        this.http.delete(
          `${this.ordersServiceUrl}/cart/items/${encodeURIComponent(productId)}`,
          {
            params: { userId, storeProfileId, shippingCost },
            headers: authorization ? { authorization } : undefined,
          },
        ),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Delete('cart')
  async clearCart(
    @Query('userId') userId = 'default-user',
    @Query('storeProfileId') storeProfileId = 'default-store',
    @Query('shippingCost') shippingCost = '8000',
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const response = await firstValueFrom(
        this.http.delete(`${this.ordersServiceUrl}/cart`, {
          params: { userId, storeProfileId, shippingCost },
          headers: authorization ? { authorization } : undefined,
        }),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Post('cart/promo')
  async applyPromo(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const input = this.asRecord(body);
      const profile = await this.getStoreProfile(
        this.readString(input.storeProfileId, 'storeProfileId'),
      );
      const customShipping = Number(input.shippingCost);
      const effectiveShipping =
        Number.isFinite(customShipping) && customShipping >= 0
          ? Math.round(customShipping)
          : profile.shippingCost;
      const response = await firstValueFrom(
        this.http.post(`${this.ordersServiceUrl}/cart/promo`, {
          ...input,
          storeProfileId: profile.id,
          shippingCost: effectiveShipping,
        }, {
          headers: authorization ? { authorization } : undefined,
        }),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Post('orders/checkout')
  async checkout(
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const input = this.asRecord(body);
      const profile = await this.getStoreProfile(
        this.readString(input.storeProfileId, 'storeProfileId'),
      );
      const customShipping = Number(input.shippingCost);
      const effectiveShipping =
        Number.isFinite(customShipping) && customShipping >= 0
          ? Math.round(customShipping)
          : profile.shippingCost;
      let deliveryAddress =
        typeof input.deliveryAddress === 'string' && input.deliveryAddress.trim()
          ? input.deliveryAddress.trim()
          : '';
      if (!deliveryAddress) {
        const authResponse = await firstValueFrom(
          this.http.get(`${this.userServiceUrl}/users/me`, {
            headers: authorization ? { authorization } : undefined,
          }),
        );
        const user = this.asRecord(authResponse.data);
        const addressList = Array.isArray(user.addresses) ? user.addresses : [];
        const address = addressList
          .map((item) => this.asRecord(item))
          .find((item) => item.id === user.selectedAddressId);
        if (!address || typeof address.address !== 'string') {
          throw new BadRequestException('Agrega y selecciona una dirección de entrega antes de pagar');
        }
        deliveryAddress = [
          address.label,
          address.address,
          address.details,
        ].filter((part) => typeof part === 'string' && part).join(' · ');
      }
      const userId =
        typeof input.userId === 'string' && input.userId.trim()
          ? input.userId.trim()
          : 'default-user';

      // Saga Step 1: Leer ítems seleccionados del carrito y reservar inventario atómicamente en catalog-service
      const selectedItems = await this.getSelectedCartItems(
        userId,
        profile.id,
        effectiveShipping,
        authorization,
      );
      if (selectedItems.length === 0) {
        throw new BadRequestException(
          'Debes seleccionar al menos un producto para procesar el pedido',
        );
      }

      const reservedItems: Array<{ productId: string; quantity: number }> = [];
      try {
        for (const item of selectedItems) {
          await this.adjustCatalogStock(
            item.productId,
            -item.quantity,
            authorization,
          );
          reservedItems.push({
            productId: item.productId,
            quantity: item.quantity,
          });
        }

        // Saga Step 2: Crear la orden en orders-service (PENDING_PAYMENT)
        const response = await firstValueFrom(
          this.http.post(
            `${this.ordersServiceUrl}/orders/checkout`,
            {
              ...input,
              storeProfileId: profile.id,
              shippingCost: effectiveShipping,
              deliveryAddress,
            },
            {
              headers: authorization ? { authorization } : undefined,
            },
          ),
        );
        return response.data;
      } catch (sagaError) {
        // Compensación Saga: si falla algún ítem o el checkout, devolver el stock reservado
        if (reservedItems.length > 0) {
          await this.compensateCatalogStock(reservedItems, authorization);
        }
        throw sagaError;
      }
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Get('orders')
  async listOrders(
    @Query('userId') userId = 'default-user',
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const response = await firstValueFrom(
        this.http.get(`${this.ordersServiceUrl}/orders`, {
          params: { userId },
          headers: authorization ? { authorization } : undefined,
        }),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Get('orders/:id')
  async getOrder(
    @Param('id') id: string,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const response = await firstValueFrom(
        this.http.get(`${this.ordersServiceUrl}/orders/${encodeURIComponent(id)}`, {
          headers: authorization ? { authorization } : undefined,
        }),
      );
      return response.data;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  @Patch('orders/:id/status')
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('authorization') authorization?: string,
  ) {
    try {
      const response = await firstValueFrom(
        this.http.patch(
          `${this.ordersServiceUrl}/orders/${encodeURIComponent(id)}/status`,
          body,
          { headers: authorization ? { authorization } : undefined },
        ),
      );
      const payload = this.asRecord(response.data);
      const order =
        payload.order && typeof payload.order === 'object'
          ? this.asRecord(payload.order)
          : payload;
      const previousStatus =
        typeof payload.previousStatus === 'string'
          ? payload.previousStatus
          : undefined;

      // Compensación Saga: si la orden pasó a CANCELLED (cancelación o fallo de pago), restaurar inventario
      if (order.status === 'CANCELLED' && previousStatus !== 'CANCELLED') {
        const rawItems = Array.isArray(order.items) ? order.items : [];
        const itemsToRestore = rawItems
          .map((entry) => this.asRecord(entry))
          .filter(
            (entry) =>
              typeof entry.productId === 'string' &&
              typeof entry.quantity === 'number' &&
              entry.quantity > 0,
          )
          .map((entry) => ({
            productId: entry.productId as string,
            quantity: entry.quantity as number,
          }));
        if (itemsToRestore.length > 0) {
          await this.compensateCatalogStock(itemsToRestore, authorization);
        }
      }

      return order;
    } catch (error) {
      this.rethrowError(error);
    }
  }

  private rethrowError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'response' in error &&
      error.response &&
      typeof error.response === 'object' &&
      'status' in error.response &&
      'data' in error.response
    ) {
      throw new HttpException(
        error.response.data as Record<string, unknown> | string,
        error.response.status as number,
      );
    }
    throw new HttpException(
      'Error al comunicarse con el servicio de pedidos (orders-service)',
      HttpStatus.BAD_GATEWAY,
    );
  }

  private asRecord(value: unknown): Record<string, unknown> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new BadRequestException('Los datos de la solicitud no son válidos');
    }
    return value as Record<string, unknown>;
  }

  private readString(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestException(`El campo ${field} es obligatorio`);
    }
    return value.trim();
  }

  private async getStoreProfile(profileId: string): Promise<{
    id: string;
    shippingCost: number;
  }> {
    if (!profileId || profileId === 'default-store') {
      return { id: 'default-store', shippingCost: 8000 };
    }
    try {
      const response = await firstValueFrom(
        this.http.get(
          `${this.userServiceUrl}/profiles/${encodeURIComponent(profileId)}`,
        ),
      );
      const profile = this.asRecord(response.data);
      const resolvedId =
        typeof profile.id === 'string' && profile.id.trim()
          ? profile.id.trim()
          : profileId;
      const shippingCost =
        typeof profile.shippingCost === 'number' &&
        Number.isSafeInteger(profile.shippingCost) &&
        profile.shippingCost >= 0
          ? profile.shippingCost
          : 8000;
      return { id: resolvedId, shippingCost };
    } catch {
      return { id: profileId, shippingCost: 8000 };
    }
  }

  private async getProductForStore(itemValue: unknown, profileId: string) {
    const item = this.asRecord(itemValue);
    const productId = this.readString(item.productId, 'productId');
    try {
      const response = await firstValueFrom(
        this.http.get(
          `${this.catalogServiceUrl}/products/${encodeURIComponent(productId)}`,
        ),
      );
      const product = this.asRecord(response.data);
      const quantity = item.quantity ?? 1;
      const matchesStore =
        profileId === 'default-store' ||
        !product.profileId ||
        product.profileId === profileId;
      if (
        !matchesStore ||
        typeof product.price !== 'number' ||
        typeof product.stock !== 'number' ||
        typeof quantity !== 'number' ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > product.stock
      ) {
        throw new BadRequestException('El producto no pertenece a esta tienda o no tiene existencias suficientes');
      }
      const requestedDescription =
        typeof item.description === 'string' && item.description.trim()
          ? item.description.trim()
          : typeof product.description === 'string'
            ? product.description
            : '';
      return {
        productId,
        name: this.readString(product.name, 'name'),
        category: this.readString(product.category, 'category'),
        description: requestedDescription,
        imageUrl: typeof product.imageUrl === 'string' ? product.imageUrl : '',
        price: product.price,
        quantity,
        availableStock: product.stock,
      };
    } catch (error) {
      this.rethrowError(error);
    }
  }

  private async fetchCatalogProduct(
    productId: string,
  ): Promise<{ name: string; stock: number } | null> {
    try {
      const response = await firstValueFrom(
        this.http.get(
          `${this.catalogServiceUrl}/products/${encodeURIComponent(productId)}`,
        ),
      );
      const product = this.asRecord(response.data);
      if (typeof product.stock === 'number' && typeof product.name === 'string') {
        return { name: product.name, stock: product.stock };
      }
      return null;
    } catch {
      return null;
    }
  }

  private async getExistingCartQuantity(
    userId: string,
    storeProfileId: string,
    productId: string,
    shippingCost: number,
    authorization?: string,
  ): Promise<number> {
    try {
      const response = await firstValueFrom(
        this.http.get(`${this.ordersServiceUrl}/cart`, {
          params: { userId, storeProfileId, shippingCost },
          headers: authorization ? { authorization } : undefined,
        }),
      );
      const cartData = this.asRecord(response.data);
      const items = Array.isArray(cartData.items) ? cartData.items : [];
      const found = items
        .map((entry) => this.asRecord(entry))
        .find((entry) => entry.productId === productId);
      return found && typeof found.quantity === 'number' ? found.quantity : 0;
    } catch {
      return 0;
    }
  }

  private async getSelectedCartItems(
    userId: string,
    storeProfileId: string,
    shippingCost: number,
    authorization?: string,
  ): Promise<Array<{ productId: string; quantity: number }>> {
    const response = await firstValueFrom(
      this.http.get(`${this.ordersServiceUrl}/cart`, {
        params: { userId, storeProfileId, shippingCost },
        headers: authorization ? { authorization } : undefined,
      }),
    );
    const cartData = this.asRecord(response.data);
    const items = Array.isArray(cartData.items) ? cartData.items : [];
    return items
      .map((entry) => this.asRecord(entry))
      .filter(
        (entry) =>
          entry.selected !== false &&
          typeof entry.productId === 'string' &&
          typeof entry.quantity === 'number' &&
          entry.quantity > 0,
      )
      .map((entry) => ({
        productId: entry.productId as string,
        quantity: entry.quantity as number,
      }));
  }

  private async adjustCatalogStock(
    productId: string,
    delta: number,
    authorization?: string,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch(
        `${this.catalogServiceUrl}/products/${encodeURIComponent(productId)}/stock`,
        { delta },
        { headers: authorization ? { authorization } : undefined },
      ),
    );
  }

  private async compensateCatalogStock(
    items: Array<{ productId: string; quantity: number }>,
    authorization?: string,
  ): Promise<void> {
    await Promise.allSettled(
      items.map((item) =>
        this.adjustCatalogStock(item.productId, item.quantity, authorization),
      ),
    );
  }
}
