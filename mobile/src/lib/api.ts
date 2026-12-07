import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const apiUrl = process.env.EXPO_PUBLIC_API_URL;
const sessionKey = 'neofin.fastify.session';
let token: string | null = null;
const listeners = new Set<(token: string | null) => void>();

async function storeSession(next: string | null) {
  if (Platform.OS !== 'web') {
    if (next) await SecureStore.setItemAsync(sessionKey, next);
    else await SecureStore.deleteItemAsync(sessionKey);
  }
  token = next;
  listeners.forEach((listener) => listener(next));
}

async function request<T>(path: string, method: string, body?: unknown, session?: string) {
  const response = await fetch(apiUrl + '/v1' + path, {
    method,
    headers: {
      ...(session ? { Authorization: 'Bearer ' + session } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 401 && session && token === session) await storeSession(null);
  const data = await response.json();
  if (response.status === 400 && path.startsWith('/auth/')) {
    throw new Error('Revisa el correo electrónico y la contraseña.');
  }
  if (!response.ok) throw new Error(data.message ?? 'No se pudo completar la operación.');
  return data as T;
}

export const auth = apiUrl ? {
  subscribe(listener: (token: string | null) => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  async restore() {
    if (Platform.OS !== 'web') token = await SecureStore.getItemAsync(sessionKey);
    return token;
  },
  async submit(email: string, password: string, register: boolean) {
    const session = await request<{ token: string }>(
      register ? '/auth/register' : '/auth/login', 'POST', { email, password },
    ).catch((error: unknown) => {
      if (error instanceof TypeError || error instanceof SyntaxError) {
        throw new Error('No se pudo conectar con la API. Comprueba la conexión y vuelve a intentarlo.');
      }
      throw error;
    });
    await storeSession(session.token);
  },
  signOut: () => storeSession(null),
} : null;

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!token) throw new Error('Inicia sesión para continuar.');
  return request<T>(path, method, body, token);
}
