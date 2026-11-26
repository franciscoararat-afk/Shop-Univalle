import {
	BadRequestException,
	Body,
	Controller,
	Delete,
	Get,
	NotFoundException,
	Param,
	Patch,
	Post,
	Req,
	UseGuards,
} from '@nestjs/common';
import { AddCustomerAddressUseCase } from '../../application/use-cases/add-customer-address.use-case.js';
import { DeleteCustomerAddressUseCase } from '../../application/use-cases/delete-customer-address.use-case.js';
import { GetCustomerAccountUseCase } from '../../application/use-cases/get-customer-account.use-case.js';
import { SelectCustomerAddressUseCase } from '../../application/use-cases/select-customer-address.use-case.js';
import {
	AddressDomainError,
	type CreateCustomerAddressInput,
} from '../../domain/entities/customer-address.entity.js';
import type { AuthenticatedRequest } from './user-auth.guard.js';
import { UserAuthGuard } from './user-auth.guard.js';

@Controller('users/me')
@UseGuards(UserAuthGuard)
export class CustomerAddressesController {
	constructor(
		private readonly getCustomerAccount: GetCustomerAccountUseCase,
		private readonly addCustomerAddress: AddCustomerAddressUseCase,
		private readonly selectCustomerAddress: SelectCustomerAddressUseCase,
		private readonly deleteCustomerAddress: DeleteCustomerAddressUseCase,
	) {}

	@Get()
	async getCurrentUser(@Req() request: AuthenticatedRequest) {
		const account = await this.getCustomerAccount.execute(request.user.sub);
		if (!account) {
			throw new NotFoundException('No se encontró la cuenta');
		}
		return account;
	}

	@Get('addresses')
	async list(@Req() request: AuthenticatedRequest) {
		const account = await this.getCustomerAccount.execute(request.user.sub);
		if (!account) {
			throw new NotFoundException('No se encontró la cuenta');
		}
		return {
			addresses: account.addresses,
			selectedAddressId: account.selectedAddressId,
		};
	}

	@Post('addresses')
	async add(
		@Req() request: AuthenticatedRequest,
		@Body() input: CreateCustomerAddressInput,
	) {
		try {
			const book = await this.addCustomerAddress.execute(
				request.user.sub,
				input,
			);
			if (!book) {
				throw new NotFoundException('No se encontró la cuenta');
			}
			return book;
		} catch (error) {
			if (error instanceof AddressDomainError) {
				throw new BadRequestException(error.message);
			}
			throw error;
		}
	}

	@Patch('addresses/:id/select')
	async select(
		@Req() request: AuthenticatedRequest,
		@Param('id') addressId: string,
	) {
		const result = await this.selectCustomerAddress.execute(
			request.user.sub,
			addressId,
		);
		if (result.status === 'ACCOUNT_NOT_FOUND') {
			throw new NotFoundException('No se encontró la cuenta');
		}
		if (result.status === 'ADDRESS_NOT_FOUND') {
			throw new NotFoundException('No se encontró la dirección indicada');
		}
		return result.book;
	}

	@Delete('addresses/:id')
	async remove(
		@Req() request: AuthenticatedRequest,
		@Param('id') addressId: string,
	) {
		const result = await this.deleteCustomerAddress.execute(
			request.user.sub,
			addressId,
		);
		if (result.status === 'ACCOUNT_NOT_FOUND') {
			throw new NotFoundException('No se encontró la cuenta');
		}
		if (result.status === 'ADDRESS_NOT_FOUND') {
			throw new NotFoundException('No se encontró la dirección indicada');
		}
		return result.book;
	}
}
