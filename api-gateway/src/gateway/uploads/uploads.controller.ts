import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  NotFoundException,
  Param,
  Post,
  Res,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import type { Response } from 'express';

const UPLOADS_ROOT = resolve(process.cwd(), 'uploads');
const ALLOWED_FOLDERS = new Set(['products', 'profile']);

function ensureDir(dir: string) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

function createDiskStorage(folder: 'products' | 'profile') {
  return diskStorage({
    destination: (
      _req: unknown,
      _file: unknown,
      cb: (error: Error | null, destination: string) => void,
    ) => {
      const target = join(UPLOADS_ROOT, folder);
      ensureDir(target);
      cb(null, target);
    },
    filename: (
      _req: unknown,
      file: { originalname?: string },
      cb: (error: Error | null, filename: string) => void,
    ) => {
      const ext = extname(file.originalname || '').toLowerCase() || '.webp';
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${unique}${ext}`);
    },
  });
}

function imageFileFilter(
  _req: unknown,
  file: { mimetype?: string },
  cb: (error: Error | null, acceptFile: boolean) => void,
) {
  if (!file.mimetype || !file.mimetype.startsWith('image/')) {
    cb(new BadRequestException('Solo se permiten archivos de imagen.'), false);
    return;
  }
  cb(null, true);
}

@Controller()
export class UploadsController {
  constructor(private readonly config: ConfigService) {}

  @Post('api/uploads/products')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: createDiskStorage('products'),
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadProductImage(
    @Headers('authorization') authorization: string | undefined,
    @UploadedFile() file?: { filename: string },
  ) {
    this.requireAuth(authorization);
    if (!file) {
      throw new BadRequestException('Debes adjuntar una imagen.');
    }
    return { imageUrl: `/uploads/products/${file.filename}` };
  }

  @Post('api/uploads/product-image')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: createDiskStorage('products'),
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadProductImageLegacy(
    @Headers('authorization') authorization: string | undefined,
    @UploadedFile() file?: { filename: string },
  ) {
    this.requireAuth(authorization);
    if (!file) {
      throw new BadRequestException('Debes adjuntar una imagen.');
    }
    return { imageUrl: `/uploads/products/${file.filename}` };
  }

  @Post('api/uploads/profile')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: createDiskStorage('profile'),
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadProfileImage(
    @Headers('authorization') authorization: string | undefined,
    @UploadedFile() file?: { filename: string },
  ) {
    this.requireAuth(authorization);
    if (!file) {
      throw new BadRequestException('Debes adjuntar una imagen.');
    }
    return { imageUrl: `/uploads/profile/${file.filename}` };
  }

  @Delete('api/uploads/products/:productId')
  deleteProductImage(
    @Headers('authorization') authorization: string | undefined,
    @Body() body?: { imageUrl?: string },
  ) {
    this.requireAuth(authorization);
    return { deleted: this.tryDeleteImage(body?.imageUrl, 'products') };
  }

  @Delete('api/uploads/product-image/:filename')
  deleteProductImageByFilename(
    @Headers('authorization') authorization: string | undefined,
    @Param('filename') filename: string,
  ) {
    this.requireAuth(authorization);
    return {
      deleted: this.tryDeleteImage(`/uploads/products/${filename}`, 'products'),
    };
  }

  @Delete('api/uploads/profile')
  deleteProfileImage(
    @Headers('authorization') authorization: string | undefined,
    @Body() body?: { imageUrl?: string },
  ) {
    this.requireAuth(authorization);
    return { deleted: this.tryDeleteImage(body?.imageUrl, 'profile') };
  }

  @Get('uploads/:folder/:filename')
  serveUploadedFile(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    if (!ALLOWED_FOLDERS.has(folder)) {
      throw new NotFoundException('Archivo no encontrado');
    }
    const safeName = basename(filename);
    const fullPath = join(UPLOADS_ROOT, folder, safeName);
    if (!existsSync(fullPath)) {
      throw new NotFoundException('Archivo no encontrado');
    }
    return res.sendFile(fullPath);
  }

  private requireAuth(authorization?: string) {
    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Se requiere una sesión válida para gestionar imágenes.',
      );
    }

    const secret =
      this.config.get<string>('JWT_SECRET') ?? process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET debe configurarse en el API Gateway');
    }

    const token = authorization.slice(7);
    const [encodedHeader, encodedPayload, signature, extra] = token.split('.');
    if (!encodedHeader || !encodedPayload || !signature || extra !== undefined) {
      throw new UnauthorizedException('Token inválido');
    }

    try {
      const header = JSON.parse(
        Buffer.from(encodedHeader, 'base64url').toString('utf8'),
      ) as { alg?: unknown };
      if (header.alg !== 'HS256') {
        throw new UnauthorizedException('Algoritmo de token no permitido');
      }

      const expected = createHmac('sha256', secret)
        .update(`${encodedHeader}.${encodedPayload}`)
        .digest();
      const actual = Buffer.from(signature, 'base64url');
      if (
        actual.length !== expected.length ||
        !timingSafeEqual(actual, expected)
      ) {
        throw new UnauthorizedException('Token inválido');
      }

      const claims = JSON.parse(
        Buffer.from(encodedPayload, 'base64url').toString('utf8'),
      ) as Record<string, unknown>;
      if (
        typeof claims.sub !== 'string' ||
        !claims.sub ||
        typeof claims.exp !== 'number' ||
        claims.exp <= Date.now() / 1000
      ) {
        throw new UnauthorizedException('Token inválido o expirado');
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Token inválido');
    }
  }

  private tryDeleteImage(
    imageUrl: string | undefined,
    folder: 'products' | 'profile',
  ): boolean {
    if (!imageUrl || !imageUrl.startsWith(`/uploads/${folder}/`)) {
      return false;
    }
    const safeName = basename(imageUrl);
    const fullPath = join(UPLOADS_ROOT, folder, safeName);
    if (!existsSync(fullPath)) {
      return false;
    }
    try {
      unlinkSync(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}
