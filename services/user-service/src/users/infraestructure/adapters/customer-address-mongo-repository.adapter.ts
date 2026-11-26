import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { CustomerAddressEntity } from '../../domain/entities/customer-address.entity.js';
import type {
	CustomerAccountSnapshot,
	CustomerAddressBook,
	CustomerAddressRepository,
} from '../../domain/ports/repositories/customer-address.repository.js';
import { UserMongoDocument } from '../persistence/user-mongo.schema.js';

@Injectable()
export class CustomerAddressMongoRepositoryAdapter
	implements CustomerAddressRepository
{
	constructor(
		@InjectModel(UserMongoDocument.name)
		private readonly userModel: Model<UserMongoDocument>,
	) {}

	async findAccountById(
		userId: string,
	): Promise<CustomerAccountSnapshot | null> {
		const user = await this.userModel
			.findById(userId)
			.select('nombre email rol addresses selectedAddressId')
			.lean()
			.exec();
		if (!user) {
			return null;
		}
		return {
			id: String(user._id),
			name: user.nombre,
			email: user.email,
			role:
				String(user.rol) === 'ADMINISTRADOR'
					? 'ADMINISTRATIVO'
					: user.rol,
			addresses: (user.addresses ?? []).map(
				(item) =>
					new CustomerAddressEntity(
						item.id,
						item.label,
						item.address,
						item.details ?? '',
					),
			),
			selectedAddressId: user.selectedAddressId ?? null,
		};
	}

	async saveAddresses(
		userId: string,
		addresses: CustomerAddressEntity[],
		selectedAddressId: string | null,
	): Promise<CustomerAddressBook | null> {
		const updated = await this.userModel
			.findByIdAndUpdate(
				userId,
				{
					$set: {
						addresses: addresses.map((item) => ({
							id: item.id,
							label: item.label,
							address: item.address,
							details: item.details,
						})),
						selectedAddressId,
					},
				},
				{ new: true },
			)
			.select('addresses selectedAddressId')
			.lean()
			.exec();
		if (!updated) {
			return null;
		}
		return {
			addresses: (updated.addresses ?? []).map(
				(item) =>
					new CustomerAddressEntity(
						item.id,
						item.label,
						item.address,
						item.details ?? '',
					),
			),
			selectedAddressId: updated.selectedAddressId ?? null,
		};
	}
}
