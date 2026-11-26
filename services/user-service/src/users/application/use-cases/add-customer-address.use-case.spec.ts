import { describe, expect, it } from '@jest/globals';
import {
	AddressDomainError,
	CustomerAddressEntity,
} from '../../domain/entities/customer-address.entity.js';
import type {
	CustomerAccountSnapshot,
	CustomerAddressRepository,
} from '../../domain/ports/repositories/customer-address.repository.js';
import { AddCustomerAddressUseCase } from './add-customer-address.use-case.js';
import { DeleteCustomerAddressUseCase } from './delete-customer-address.use-case.js';

describe('CustomerAddress use cases', () => {
	it('adds a validated address, selects it, and updates selection when deleted', async () => {
		const account: CustomerAccountSnapshot = {
			id: 'user-1',
			name: 'Estudiante Demo',
			email: 'estudiante.demo@correounivalle.edu.co',
			role: 'ESTUDIANTE',
			addresses: [
				new CustomerAddressEntity('addr-1', 'Campus', 'Calle 13 #100-00', ''),
			],
			selectedAddressId: 'addr-1',
		};

		const repository: CustomerAddressRepository = {
			findAccountById: async () => ({ ...account, addresses: [...account.addresses] }),
			saveAddresses: async (_userId, addresses, selectedAddressId) => {
				account.addresses = addresses;
				account.selectedAddressId = selectedAddressId;
				return { addresses, selectedAddressId };
			},
		};

		const addUseCase = new AddCustomerAddressUseCase(repository);
		const deleteUseCase = new DeleteCustomerAddressUseCase(repository);

		const afterAdd = await addUseCase.execute('user-1', {
			label: 'Casa',
			address: 'Carrera 80 #15-20',
			details: 'Apto 301',
		});

		expect(afterAdd?.addresses).toHaveLength(2);
		const addedId = afterAdd!.selectedAddressId!;
		expect(addedId).not.toBe('addr-1');

		const afterDelete = await deleteUseCase.execute('user-1', addedId);
		expect(afterDelete.status).toBe('OK');
		if (afterDelete.status === 'OK') {
			expect(afterDelete.book.addresses).toHaveLength(1);
			expect(afterDelete.book.selectedAddressId).toBe('addr-1');
		}
	});

	it('rejects empty address fields with AddressDomainError', async () => {
		const repository: CustomerAddressRepository = {
			findAccountById: async () => null,
			saveAddresses: async () => null,
		};
		const addUseCase = new AddCustomerAddressUseCase(repository);
		await expect(
			addUseCase.execute('user-1', { label: '', address: '' }),
		).rejects.toThrow(AddressDomainError);
	});
});
