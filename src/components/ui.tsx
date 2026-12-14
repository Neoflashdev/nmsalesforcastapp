// Shared buttons and segmented tabs, with the app's press and slide animations.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Reanimated, { FadeInDown, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { CheckCircle2, LucideIcon } from 'lucide-react-native';
import { theme } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A pressable that shrinks a little while held. */
export function PressableScale({ style, children, onPressIn, onPressOut, disabled, ...props }: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> }) {
  const scale = useRef(new Animated.Value(1)).current;
  const still = useReducedMotion();
  const to = (value: number) => {
    if (!still) Animated.spring(scale, { toValue: value, speed: 40, bounciness: 4, useNativeDriver: true }).start();
  };
  return (
    <AnimatedPressable
      {...props}
      disabled={disabled}
      onPressIn={(e) => { to(0.97); onPressIn?.(e); }}
      onPressOut={(e) => { to(1); onPressOut?.(e); }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

type Variant = 'primary' | 'secondary' | 'danger' | 'success';

const VARIANTS: Record<Variant, { background: string; text: string }> = {
  primary: { background: theme.colors.blue, text: '#ffffff' },
  secondary: { background: theme.colors.blueBg, text: theme.colors.blue },
  danger: { background: theme.colors.redBg, text: theme.colors.red },
  success: { background: theme.colors.green, text: '#ffffff' },
};

export function Button({ label, icon: Icon, variant = 'primary', loading, disabled, onPress, style }: {
  label?: string; icon?: LucideIcon; variant?: Variant; loading?: boolean; disabled?: boolean;
  onPress: () => void; style?: StyleProp<ViewStyle>;
}) {
  const { background, text } = VARIANTS[variant];
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.button, { backgroundColor: background, opacity: disabled ? 0.5 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={text} /> : (
        <>
          {Icon && <Icon size={16} color={text} />}
          {label && <Text style={[styles.buttonText, { color: text }]}>{label}</Text>}
        </>
      )}
    </PressableScale>
  );
}

/** A short "done" message at the bottom of the screen; goes away by itself. */
export function Toast({ message, onHide }: { message: string; onHide: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onHide, 2000);
    return () => clearTimeout(timer);
  }, [message]);
  if (!message) return null;
  return (
    <Reanimated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(200)} style={styles.toast} pointerEvents="none" accessibilityLiveRegion="polite">
      <CheckCircle2 size={18} color="#ffffff" />
      <Text style={styles.toastText}>{message}</Text>
    </Reanimated.View>
  );
}

/** Lets a spinner appear on screen before work that keeps the app busy. */
export const nextFrame = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/** Tabs with a pill that slides to the chosen one. `onDark` is for the green header area. */
export function Segments<T extends string>({ options, value, onChange, onDark, style }: {
  options: { id: T; label: string }[]; value: T; onChange: (id: T) => void; onDark?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const item = width / options.length;
  const x = useRef(new Animated.Value(0)).current;
  const still = useReducedMotion();
  const placed = useRef(false);

  useEffect(() => {
    if (!item) return;
    if (still || !placed.current) x.setValue(index * item);
    else Animated.timing(x, { toValue: index * item, duration: 220, useNativeDriver: true }).start();
    placed.current = true;
  }, [index, item, still]);

  return (
    <View style={[styles.segments, onDark ? styles.segmentsDark : styles.segmentsLight, style]}>
      <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {item > 0 && (
          <Animated.View style={[styles.pill, { width: item, backgroundColor: onDark ? '#ffffff' : theme.colors.brand, transform: [{ translateX: x }] }]} />
        )}
        {options.map((o) => {
          const on = o.id === value;
          const color = on ? (onDark ? theme.colors.brand : '#ffffff') : onDark ? theme.colors.brandSub : theme.colors.textSecondary;
          return (
            <Pressable key={o.id} style={styles.segment} onPress={() => onChange(o.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[styles.segmentText, { color }]} numberOfLines={1}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 16, borderRadius: theme.radius.full },
  buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  segments: { borderRadius: theme.radius.full, padding: 3 },
  segmentsLight: { backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border },
  segmentsDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  track: { flexDirection: 'row' },
  pill: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: theme.radius.full },
  segment: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  toast: { position: 'absolute', left: 24, right: 24, bottom: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 16, borderRadius: theme.radius.full, backgroundColor: theme.colors.brand, elevation: 4 },
  toastText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#ffffff' },
});
