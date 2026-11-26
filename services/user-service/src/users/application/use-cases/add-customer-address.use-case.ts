import { randomUUID } from 'node:crypto';
import {
	CustomerAddressEntity,
	type CreateCustomerAddressInput,
} from '../../domain/entities/customer-address.entity.js';
import type {
	CustomerAddressBook,
	CustomerAddressRepository,
} from '../../domain/ports/repositories/customer-address.repository.js';

export class AddCustomerAddressUseCase {
	constructor(
		private readonly addressRepository: CustomerAddressRepository,
	) {}

	async execute(
		userId: string,
		input: CreateCustomerAddressInput,
	): Promise<CustomerAddressBook | null> {
		const newAddress = CustomerAddressEntity.create(randomUUID(), input);
		const account = await this.addressRepository.findAccountById(userId);
		if (!account) {
			return null;
		}
		const nextAddresses = [...account.addresses, newAddress];
		return this.addressRepository.saveAddresses(
			userId,
			nextAddresses,
			newAddress.id,
		);
	}
}
