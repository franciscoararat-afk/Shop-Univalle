import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivateAccountUseCase } from './application/use-cases/activate-account.use-case.js';
import { AddCustomerAddressUseCase } from './application/use-cases/add-customer-address.use-case.js';
import { CleanupProfileImageUseCase } from './application/use-cases/cleanup-profile-image.use-case.js';
import { DeleteCustomerAddressUseCase } from './application/use-cases/delete-customer-address.use-case.js';
import { GetCustomerAccountUseCase } from './application/use-cases/get-customer-account.use-case.js';
import { GetMyProfileUseCase } from './application/use-cases/get-my-profile.use-case.js';
import { GetPublicProfileUseCase } from './application/use-cases/get-public-profile.use-case.js';
import { ListProfilesUseCase } from './application/use-cases/list-profiles.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { SelectCustomerAddressUseCase } from './application/use-cases/select-customer-address.use-case.js';
import { SetProfileStatusUseCase } from './application/use-cases/set-profile-status.use-case.js';
import { UpdateProfileUseCase } from './application/use-cases/update-profile.use-case.js';
import {
	AUTHENTICATION_REPOSITORY,
	type AuthenticationRepository,
} from './domain/ports/repositories/authentication.repository.js';
import {
	CUSTOMER_ADDRESS_REPOSITORY,
	type CustomerAddressRepository,
} from './domain/ports/repositories/customer-address.repository.js';
import {
	PROFILE_REPOSITORY,
	type ProfileRepository,
} from './domain/ports/repositories/profile.repository.js';
import {
	PASSWORD_HASHER,
	type PasswordHasher,
} from './domain/ports/security/password-hasher.js';
import {
	PASSWORD_VERIFIER,
	type PasswordVerifier,
} from './domain/ports/security/password-verifier.js';
import {
	TOKEN_SIGNER,
	type TokenSigner,
} from './domain/ports/security/token-signer.js';
import { BcryptPasswordAdapter } from './infraestructure/adapters/bcrypt-password.adapter.js';
import { CustomerAddressMongoRepositoryAdapter } from './infraestructure/adapters/customer-address-mongo-repository.adapter.js';
import { JwtTokenSignerAdapter } from './infraestructure/adapters/jwt-token-signer.adapter.js';
import { ProfileMongoRepositoryAdapter } from './infraestructure/adapters/profile-mongo-repository.adapter.js';
import { UserRepositoryAdapter } from './infraestructure/adapters/user-mongo-repository.adapter.js';
import {
	AuthorizedEmailMongoDocument,
	AuthorizedEmailMongoSchema,
	ProfileMongoDocument,
	ProfileMongoSchema,
	UserMongoDocument,
	UserMongoSchema,
} from './infraestructure/persistence/user-mongo.schema.js';
import { AuthController } from './infraestructure/http/auth.controller.js';
import { CustomerAddressesController } from './infraestructure/http/customer-addresses.controller.js';
import { ProfilesController } from './infraestructure/http/profiles.controller.js';
import {
	AdministrativeGuard,
	UserAuthGuard,
} from './infraestructure/http/user-auth.guard.js';

@Module({
	imports: [
		JwtModule.registerAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				secret:
					config.get<string>('JWT_SECRET') ??
					'univalle-shop-dev-jwt-secret-2026',
				signOptions: { expiresIn: '24h' },
			}),
		}),
		MongooseModule.forFeature([
			{ name: UserMongoDocument.name, schema: UserMongoSchema },
			{
				name: AuthorizedEmailMongoDocument.name,
				schema: AuthorizedEmailMongoSchema,
			},
			{ name: ProfileMongoDocument.name, schema: ProfileMongoSchema },
		]),
	],
	controllers: [AuthController, ProfilesController, CustomerAddressesController],
	providers: [
		UserRepositoryAdapter,
		ProfileMongoRepositoryAdapter,
		CustomerAddressMongoRepositoryAdapter,
		UserAuthGuard,
		AdministrativeGuard,
		BcryptPasswordAdapter,
		JwtTokenSignerAdapter,
		{
			provide: AUTHENTICATION_REPOSITORY,
			useExisting: UserRepositoryAdapter,
		},
		{
			provide: PROFILE_REPOSITORY,
			useExisting: ProfileMongoRepositoryAdapter,
		},
		{
			provide: CUSTOMER_ADDRESS_REPOSITORY,
			useExisting: CustomerAddressMongoRepositoryAdapter,
		},
		{ provide: PASSWORD_HASHER, useExisting: BcryptPasswordAdapter },
		{
			provide: PASSWORD_VERIFIER,
			useExisting: BcryptPasswordAdapter,
		},
		{
			provide: TOKEN_SIGNER,
			useExisting: JwtTokenSignerAdapter,
		},
		{
			provide: ActivateAccountUseCase,
			useFactory: (
				repository: AuthenticationRepository,
				passwordHasher: PasswordHasher,
			) => new ActivateAccountUseCase(repository, passwordHasher),
			inject: [AUTHENTICATION_REPOSITORY, PASSWORD_HASHER],
		},
		{
			provide: LoginUseCase,
			useFactory: (
				repository: AuthenticationRepository,
				passwordVerifier: PasswordVerifier,
				tokenSigner: TokenSigner,
			) => new LoginUseCase(repository, passwordVerifier, tokenSigner),
			inject: [
				AUTHENTICATION_REPOSITORY,
				PASSWORD_VERIFIER,
				TOKEN_SIGNER,
			],
		},
		{
			provide: ListProfilesUseCase,
			useFactory: (repository: ProfileRepository) =>
				new ListProfilesUseCase(repository),
			inject: [PROFILE_REPOSITORY],
		},
		{
			provide: GetMyProfileUseCase,
			useFactory: (repository: ProfileRepository) =>
				new GetMyProfileUseCase(repository),
			inject: [PROFILE_REPOSITORY],
		},
		{
			provide: GetPublicProfileUseCase,
			useFactory: (repository: ProfileRepository) =>
				new GetPublicProfileUseCase(repository),
			inject: [PROFILE_REPOSITORY],
		},
		{
			provide: UpdateProfileUseCase,
			useFactory: (repository: ProfileRepository) =>
				new UpdateProfileUseCase(repository),
			inject: [PROFILE_REPOSITORY],
		},
		{
			provide: SetProfileStatusUseCase,
			useFactory: (repository: ProfileRepository) =>
				new SetProfileStatusUseCase(repository),
			inject: [PROFILE_REPOSITORY],
		},
		{
			provide: CleanupProfileImageUseCase,
			useFactory: (repository: ProfileRepository) =>
				new CleanupProfileImageUseCase(repository),
			inject: [PROFILE_REPOSITORY],
		},
		{
			provide: GetCustomerAccountUseCase,
			useFactory: (repository: CustomerAddressRepository) =>
				new GetCustomerAccountUseCase(repository),
			inject: [CUSTOMER_ADDRESS_REPOSITORY],
		},
		{
			provide: AddCustomerAddressUseCase,
			useFactory: (repository: CustomerAddressRepository) =>
				new AddCustomerAddressUseCase(repository),
			inject: [CUSTOMER_ADDRESS_REPOSITORY],
		},
		{
			provide: SelectCustomerAddressUseCase,
			useFactory: (repository: CustomerAddressRepository) =>
				new SelectCustomerAddressUseCase(repository),
			inject: [CUSTOMER_ADDRESS_REPOSITORY],
		},
		{
			provide: DeleteCustomerAddressUseCase,
			useFactory: (repository: CustomerAddressRepository) =>
				new DeleteCustomerAddressUseCase(repository),
			inject: [CUSTOMER_ADDRESS_REPOSITORY],
		},
	],
	exports: [ActivateAccountUseCase, LoginUseCase],
})
export class UsersModule {}
