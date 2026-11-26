import type {
	CustomerAddressBook,
	CustomerAddressRepository,
} from '../../domain/ports/repositories/customer-address.repository.js';

export type AddressActionResult =
	| { status: 'ACCOUNT_NOT_FOUND' }
	| { status: 'ADDRESS_NOT_FOUND' }
	| { status: 'OK'; book: CustomerAddressBook };

export class SelectCustomerAddressUseCase {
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
		if (!account.addresses.some((address) => address.id === addressId)) {
			return { status: 'ADDRESS_NOT_FOUND' };
		}
		const saved = await this.addressRepository.saveAddresses(
			userId,
			account.addresses,
			addressId,
		);
		if (!saved) {
			return { status: 'ACCOUNT_NOT_FOUND' };
		}
		return { status: 'OK', book: saved };
	}
}
