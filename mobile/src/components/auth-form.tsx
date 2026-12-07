import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Image, Keyboard, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'uniwind/components';
import { auth } from '../lib/api';
import { Card } from './Card';
import { ScreenHeader } from './ScreenHeader';

const inputStyle = 'rounded-input bg-canvas px-3 py-3 text-ink';

export function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const title = register ? 'Crear cuenta' : 'Iniciar sesión';

  async function submit() {
    if (!auth || submitting.current) return;
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setMessage('Introduce un correo electrónico válido.');
      return;
    }

    const length = Array.from(password).length;
    if (register && (length < 10 || length > 128)) {
      setMessage('La contraseña debe tener entre 10 y 128 caracteres.');
      return;
    }
    if (!password || length > 128) {
      setMessage('Introduce una contraseña de hasta 128 caracteres.');
      return;
    }

    submitting.current = true;
    setBusy(true);
    setMessage('');
    Keyboard.dismiss();
    try {
      await auth.submit(address, password, register);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo completar la operación.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function goBack() {
    if (submitting.current) return;
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View className="bg-canvas px-5">
        <ScreenHeader title={title} subtitle="NeoFin" actions={register && !busy ? [
          { id: 'back', icon: 'arrow-back', label: 'Volver a iniciar sesión', onPress: goBack },
        ] : undefined} />
      </View>
      <KeyboardAvoidingView className="flex-1 bg-canvas" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-5 pt-2 pb-10">
          <Image
            accessible={false}
            source={register ? require('../../assets/auth-register.png') : require('../../assets/auth-login.png')}
            resizeMode="contain"
            style={{ width: '100%', height: 136 }}
          />
          <Card className="gap-4">
            <View className="gap-1">
              <Text className="text-sm font-semibold text-ink">Correo electrónico</Text>
              <TextInput accessibilityLabel="Correo electrónico" autoComplete="email" autoCapitalize="none"
                autoCorrect={false} keyboardType="email-address" maxLength={254} editable={!!auth && !busy}
                value={email} onChangeText={setEmail} className={inputStyle} />
            </View>
            <View className="gap-1">
              <Text className="text-sm font-semibold text-ink">Contraseña</Text>
              <TextInput accessibilityLabel="Contraseña" autoComplete={register ? 'new-password' : 'current-password'}
                autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!!auth && !busy}
                value={password} onChangeText={setPassword} onSubmitEditing={() => void submit()} className={inputStyle} />
              {register && <Text className="text-sm text-ink-secondary">Entre 10 y 128 caracteres.</Text>}
            </View>
            {!!message && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="text-sm text-ink">{message}</Text>}
            {!auth && <Text className="text-sm text-ink-secondary">Configura la URL de la API para continuar.</Text>}
            <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy || !auth }}
              disabled={busy || !auth} onPress={() => void submit()}
              className="items-center rounded-input bg-primary px-4 py-3.5 disabled:opacity-50">
              <Text className="font-bold text-white">{busy ? (register ? 'Creando cuenta…' : 'Iniciando sesión…') : title}</Text>
            </Pressable>
          </Card>
          {!register && (
            <Pressable accessibilityRole="link" disabled={busy} onPress={() => router.push('/registro')}
              className="items-center py-3">
              <Text className="font-semibold text-primary">Crear cuenta</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
