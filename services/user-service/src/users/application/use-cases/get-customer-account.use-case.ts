import type {
	CustomerAccountSnapshot,
	CustomerAddressRepository,
} from '../../domain/ports/repositories/customer-address.repository.js';

export class GetCustomerAccountUseCase {
	constructor(
		private readonly addressRepository: CustomerAddressRepository,
	) {}

	execute(userId: string): Promise<CustomerAccountSnapshot | null> {
		return this.addressRepository.findAccountById(userId);
	}
}
