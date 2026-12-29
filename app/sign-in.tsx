import { useState } from 'react';
import { View } from 'react-native';
import { toast } from '@/components/toast';
import { Button, Card, Field, Logo, Screen, Txt } from '@/components/ui';
import { api, authenticate, useConfig } from '@/lib/api';
import { hero, radius, space } from '@/lib/theme';

type Mode = 'login' | 'register' | 'forgot' | 'reset';
const COPY: Record<Mode, { title: string; action: string }> = {
  login: { title: 'Welcome back', action: 'Sign in' },
  register: { title: 'Create your account', action: 'Create account' },
  forgot: { title: 'Reset your password', action: 'Email me a code' },
  reset: { title: 'Enter your code', action: 'Set new password' },
};

export default function SignIn() {
  const config = useConfig().data;
  const [mode, setMode] = useState<Mode>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const go = (m: Mode) => { setMode(m); setError(''); setPassword(''); };

  const submit = async () => {
    const creating = mode === 'register' || mode === 'reset';
    if (mode === 'register' && !name.trim()) return setError('Tell us what to call you.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (creating && password.length < 10) return setError('Use at least 10 characters for your password.');
    setError(''); setBusy(true);
    try {
      if (mode === 'forgot') {
        await api('/auth/forgot', 'POST', { email });
        toast('If that account exists, a code is on its way');
        go('reset');
      } else await authenticate(mode, mode === 'register' ? { name, email, password } : mode === 'reset' ? { email, code, password } : { email, password });
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <Screen title="HealthStack">
      <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', gap: space.lg }}>
        <View style={{ backgroundColor: hero.bg, borderRadius: radius.lg, padding: space.xl, gap: space.lg }}>
          <Logo />
          <Txt v="h1" aria-level={2} color={hero.ink}>Food, movement and weight in one place.</Txt>
          <Txt color={hero.soft}>Every insight tells you which of your own days it came from.</Txt>
        </View>
        <Card title={COPY[mode].title}>
          {mode === 'register' && <Field label="Name" value={name} onChangeText={setName} autoComplete="name" maxLength={80} />}
          <Field label="Email" value={email} onChangeText={setEmail} inputMode="email" autoCapitalize="none" autoComplete="email" />
          {mode === 'reset' && <Field label="Code from the email" value={code} onChangeText={setCode} autoCapitalize="characters" autoComplete="one-time-code" />}
          {mode !== 'forgot' && <Field label={mode === 'reset' ? 'New password' : 'Password'} value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} hint={mode === 'login' ? undefined : 'At least 10 characters'} onSubmitEditing={submit} />}
          {!!error && <Txt role="alert" style={{ fontWeight: '600' }}>{error}</Txt>}
          <Button label={COPY[mode].action} busy={busy} onPress={submit} />
          {mode === 'login' && config?.email && <Button kind="quiet" label="Forgot password" onPress={() => go('forgot')} />}
          <Button kind="quiet" label={mode === 'login' ? 'Create an account' : 'I already have an account'} onPress={() => go(mode === 'login' ? 'register' : 'login')} />
        </Card>
        <Txt v="small" soft>For general wellness, not medical advice. For people aged 13 and over.</Txt>
      </View>
    </Screen>
  );
}
