import type { CustomerAddressRepository } from '../../domain/ports/repositories/customer-address.repository.js';
import type { AddressActionResult } from './select-customer-address.use-case.js';

export class DeleteCustomerAddressUseCase {
	constructor(
		private readonly addressRepository: CustomerAddressRepository,
	) {}

	async execute(
		userId: string,
		addressId: string,
	): Promise<AddressActionResult> {
		const account = await this.addressRepository.findAccountById(userId);
		if (!account) {
			return { status: 'ACCOUNT_NOT_FOUND' };
		}
		const nextAddresses = account.addresses.filter(
			(address) => address.id !== addressId,
		);
		if (nextAddresses.length === account.addresses.length) {
			return { status: 'ADDRESS_NOT_FOUND' };
		}
		const nextSelected =
			account.selectedAddressId === addressId
				? (nextAddresses[0]?.id ?? null)
				: account.selectedAddressId;

		const saved = await this.addressRepository.saveAddresses(
			userId,
			nextAddresses,
			nextSelected,
		);
		if (!saved) {
			return { status: 'ACCOUNT_NOT_FOUND' };
		}
		return { status: 'OK', book: saved };
	}
}
