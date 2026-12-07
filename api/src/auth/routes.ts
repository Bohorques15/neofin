import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../db/database.js';
import { object } from '../db/schema.js';

const deriveKey = (password: string, salt: string, length: number) => new Promise<Buffer>((resolve, reject) => {
  scrypt(password, salt, length, (error, key) => error ? reject(error) : resolve(key));
});
const fallbackSalt = randomBytes(16).toString('hex');
const emptyHash = Buffer.alloc(64);

interface Credentials { email: string; password: string }

function schema(minLength: number) {
  return {
    body: object({
      email: { type: 'string', format: 'email', maxLength: 254 },
      password: { type: 'string', minLength, maxLength: 128 },
    }),
    response: { 200: object({ token: { type: 'string' } }), 201: object({ token: { type: 'string' } }) },
  };
}

export const registerAuth: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.post<{ Body: Credentials }>('/auth/register', { schema: schema(10) }, async ({ body }, reply) => {
    const id = randomUUID();
    const salt = randomBytes(16).toString('hex');
    const hash = await deriveKey(body.password, salt, 64);
    const created = db.query(
      `INSERT INTO users (id, email, password_salt, password_hash) VALUES ($1,$2,$3,$4)
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      [id, body.email.toLowerCase(), salt, hash.toString('hex')],
    );
    if (!created.rowCount) return reply.code(409).send({ message: 'Ya existe una cuenta con ese correo.' });
    return reply.code(201).send({ token: await reply.jwtSign({ sub: id }) });
  });

  app.post<{ Body: Credentials }>('/auth/login', { schema: schema(1) }, async ({ body }, reply) => {
    const user = db.query(
      'SELECT id, password_salt, password_hash FROM users WHERE email = $1', [body.email.toLowerCase()],
    ).rows[0];
    const salt = user ? String(user.password_salt) : fallbackSalt;
    const hash = await deriveKey(body.password, salt, 64);
    const expected = user ? Buffer.from(String(user.password_hash), 'hex') : emptyHash;
    if (!timingSafeEqual(hash, expected) || !user) {
      return reply.code(401).send({ message: 'Correo o contraseña incorrectos.' });
    }
    return { token: await reply.jwtSign({ sub: String(user.id) }) };
  });
};
