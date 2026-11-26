import type { CustomerAddressEntity } from '../../entities/customer-address.entity.js';
import type { UserRole } from '../../entities/user-entity.js';

export const CUSTOMER_ADDRESS_REPOSITORY = Symbol('CUSTOMER_ADDRESS_REPOSITORY');

export interface CustomerAddressBook {
	addresses: CustomerAddressEntity[];
	selectedAddressId: string | null;
}

export interface CustomerAccountSnapshot extends CustomerAddressBook {
	id: string;
	name: string;
	email: string;
	role: UserRole;
}

export interface CustomerAddressRepository {
	findAccountById(userId: string): Promise<CustomerAccountSnapshot | null>;
	saveAddresses(
		userId: string,
		addresses: CustomerAddressEntity[],
		selectedAddressId: string | null,
	): Promise<CustomerAddressBook | null>;
}
