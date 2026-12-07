import type { FastifyJWTOptions } from '@fastify/jwt';

export function jwtOptions(secret: string): FastifyJWTOptions {
  if (Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET debe tener al menos 32 bytes.');
  return {
    secret,
    sign: { algorithm: 'HS256', iss: 'neofin', aud: 'authenticated', expiresIn: '1d' },
    verify: {
      algorithms: ['HS256'],
      allowedIss: 'neofin',
      allowedAud: 'authenticated',
      requiredClaims: ['iss', 'aud', 'exp', 'sub'],
    },
  };
}
