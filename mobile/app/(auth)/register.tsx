import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/context/auth.context';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import {
  Colors, FontSize, FontWeight, LineHeight, Radius, Shadow, Spacing,
} from '@/constants/theme';

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName:  z.string().min(1, 'Required'),
  email:     z.string().email('Enter a valid email'),
  phone:     z
    .string()
    .regex(/^\+263\d{9}$/, 'Use format +263XXXXXXXXX')
    .optional()
    .or(z.literal('')),
  password:  z.string().min(8, 'At least 8 characters'),
});

type FormData = z.infer<typeof schema>;

export default function RegisterScreen() {
  const { signIn } = useAuth();
  const [error, setError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      const res = await authService.register({
        ...data,
        phone: data.phone || undefined,
        role:  'PATIENT',
      });
      await signIn(res.user, res.token);
    } catch (e: any) {
      setError(e.message ?? 'Registration failed. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Brand mark ──────────────────────────────────────────────────── */}
        <View style={styles.brand}>
          <View style={styles.brandLogoWrap}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.brandTagline}>Your medicine, nearby</Text>
        </View>

        {/* ── Form card ───────────────────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create Account</Text>
          <Text style={styles.cardSubtitle}>Free · takes under a minute</Text>

          {/* Error banner */}
          {!!error && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={Colors.errorDark} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          )}

          {/* Name row */}
          <View style={styles.nameRow}>
            <View style={{ flex: 1 }}>
              <Controller
                control={control}
                name="firstName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="First name"
                    placeholder="Tendai"
                    autoCapitalize="words"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.firstName?.message}
                  />
                )}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Controller
                control={control}
                name="lastName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Last name"
                    placeholder="Moyo"
                    autoCapitalize="words"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.lastName?.message}
                  />
                )}
              />
            </View>
          </View>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email"
                placeholder="tendai@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
                leftIcon={<Ionicons name="mail-outline" size={17} color={Colors.textMuted} />}
              />
            )}
          />

          <Controller
            control={control}
            name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Phone (optional)"
                placeholder="+263771234567"
                keyboardType="phone-pad"
                value={value as string}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.phone?.message}
                hint="Zimbabwe number — used for reservation notifications"
                leftIcon={<Ionicons name="call-outline" size={17} color={Colors.textMuted} />}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password"
                placeholder="••••••••"
                secureTextEntry
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.password?.message}
                hint="At least 8 characters"
                leftIcon={<Ionicons name="lock-closed-outline" size={17} color={Colors.textMuted} />}
              />
            )}
          />

          <Button
            label="Create Account"
            loading={isSubmitting}
            fullWidth
            size="lg"
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <Link href="/(auth)/login" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.footerLink}> Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex:      { flex: 1, backgroundColor: Colors.primary },
  container: {
    flexGrow:          1,
    backgroundColor:   Colors.primary,
    justifyContent:    'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical:   Spacing.xxl,
  },

  // Brand
  brand: {
    alignItems:   'center',
    marginBottom: Spacing.xl,
  },
  brandLogoWrap: {
    width:           160,
    height:          160,
    borderRadius:    80,
    borderWidth:     2,
    borderColor:     'rgba(255,255,255,0.4)',
    marginBottom:    Spacing.sm,
    alignSelf:       'center',
    overflow:        'hidden',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  brandLogo: {
    width:    320,
    height:   320,
    position: 'absolute',
    top:      -80,
    left:     -80,
  },
  brandTagline: {
    fontSize:  FontSize.sm,
    color:     'rgba(255,255,255,0.7)',
    marginTop: Spacing.xxs,
  },

  // Card
  card: {
    backgroundColor: Colors.surface,
    borderRadius:    Radius.xl,
    padding:         Spacing.lg,
    ...Shadow.lg,
  },
  cardTitle: {
    fontSize:   FontSize.xl,
    fontWeight: FontWeight.bold,
    color:      Colors.text,
    marginBottom: Spacing.xxs + 2,
  },
  cardSubtitle: {
    fontSize:     FontSize.sm,
    color:        Colors.textSecondary,
    marginBottom: Spacing.lg,
  },

  nameRow: {
    flexDirection: 'row',
    gap:           Spacing.sm,
  },

  // Error
  errorBanner: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.xs,
    backgroundColor: Colors.errorLight,
    borderWidth:     1,
    borderColor:     '#FECACA',
    borderRadius:    Radius.md,
    padding:         Spacing.sm + 2,
    marginBottom:    Spacing.md,
  },
  errorBannerText: {
    flex:       1,
    fontSize:   FontSize.sm,
    color:      Colors.errorDark,
    lineHeight: LineHeight.sm,
  },

  // Footer
  footer: {
    flexDirection:  'row',
    justifyContent: 'center',
    alignItems:     'center',
    marginTop:      Spacing.lg,
  },
  footerText: {
    fontSize: FontSize.sm,
    color:    Colors.textSecondary,
  },
  footerLink: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: FontWeight.semibold,
  },
});
