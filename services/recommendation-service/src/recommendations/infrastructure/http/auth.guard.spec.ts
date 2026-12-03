import { describe, expect, it } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard.js';

describe('AuthGuard', () => {
  it('accepts a signed token and rejects invalid or expired tokens', async () => {
    const oldSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'test-secret';
    try {
      const jwt = new JwtService();
      const guard = new AuthGuard(jwt);
      const request = { headers: {} } as AuthenticatedRequest;
      const context = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
      request.headers.authorization = `Bearer ${jwt.sign({ sub: 'user-1' }, { secret: 'test-secret', expiresIn: 60 })}`;
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.user.sub).toBe('user-1');
      request.headers.authorization = `Bearer ${jwt.sign({ sub: 'user-1' }, { secret: 'wrong', expiresIn: 60 })}`;
      await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
      request.headers.authorization = `Bearer ${jwt.sign({ sub: 'user-1', exp: 1 }, { secret: 'test-secret' })}`;
      await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    } finally {
      if (oldSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = oldSecret;
    }
  });
});
