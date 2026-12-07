import '../global.css';
import { Stack } from 'expo-router';
import { SessionGate, Wallet } from '../src/components/SessionGate';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  if (!loaded) return null;

  return (
    <SessionGate>
      {(signedIn) => (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#F0F4F9' },
          }}
          screenLayout={({ route, children }) =>
            route.name === 'login' || route.name === 'registro' ? children : <Wallet>{children}</Wallet>
          }
        >
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="login" />
            <Stack.Screen name="registro" />
          </Stack.Protected>
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="cuentas" />
            <Stack.Screen name="categorias" />
            <Stack.Screen name="iniciar-transaccion" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
            <Stack.Screen name="nueva-transaccion" options={{ presentation: 'modal' }} />
          </Stack.Protected>
        </Stack>
      )}
    </SessionGate>
  );
}
