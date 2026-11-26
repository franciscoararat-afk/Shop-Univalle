export class AddressDomainError extends Error {}

export interface CreateCustomerAddressInput {
	label?: unknown;
	address?: unknown;
	details?: unknown;
}

export class CustomerAddressEntity {
	constructor(
		public readonly id: string,
		public readonly label: string,
		public readonly address: string,
		public readonly details: string = '',
	) {}

	static create(
		id: string,
		input: CreateCustomerAddressInput,
	): CustomerAddressEntity {
		if (
			!input ||
			typeof input.label !== 'string' ||
			!input.label.trim() ||
			input.label.trim().length > 40 ||
			typeof input.address !== 'string' ||
			!input.address.trim() ||
			input.address.trim().length > 240 ||
			(input.details !== undefined &&
				(typeof input.details !== 'string' ||
					input.details.trim().length > 240))
		) {
			throw new AddressDomainError(
				'Completa una etiqueta y dirección válidas',
			);
		}

		return new CustomerAddressEntity(
			id,
			input.label.trim(),
			input.address.trim(),
			typeof input.details === 'string' ? input.details.trim() : '',
		);
	}
}
