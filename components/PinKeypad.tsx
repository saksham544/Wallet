import React from 'react';
import { View, Text, Pressable, Animated, useRef } from 'react-native';
import { Delete } from 'lucide-react-native';
import { COLORS } from '@/constants/Colors';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

interface PinKeypadProps {
  pin: string;
  onPinChange: (pin: string) => void;
  maxLength?: number;
}

function KeyButton({ label, onPress, isDelete }: { label: string; onPress: () => void; isDelete?: boolean }) {
  const scale = React.useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.92, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1, alignItems: 'center' }}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: COLORS.surface,
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        }}
      >
        {isDelete ? (
          <Delete size={22} color={COLORS.text} />
        ) : (
          <Text style={{ fontSize: 24, fontWeight: '600', color: COLORS.text, fontFamily: 'Nunito_700Bold' }}>
            {label}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function PinDots({ pin, maxLength = 4 }: { pin: string; maxLength?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 16, justifyContent: 'center', marginVertical: 24 }}>
      {Array.from({ length: maxLength }).map((_, i) => (
        <View
          key={i}
          style={{
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: i < pin.length ? COLORS.primary : COLORS.surfaceSecondary,
            borderWidth: 2,
            borderColor: i < pin.length ? COLORS.primary : COLORS.border,
          }}
        />
      ))}
    </View>
  );
}

export function PinKeypad({ pin, onPinChange, maxLength = 4 }: PinKeypadProps) {
  const handlePress = (digit: string) => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (pin.length < maxLength) {
      console.log(`[PIN] Digit pressed: ${digit}, current length: ${pin.length}`);
      onPinChange(pin + digit);
    }
  };

  const handleDelete = () => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (pin.length > 0) {
      onPinChange(pin.slice(0, -1));
    }
  };

  const rows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['', '0', 'del'],
  ];

  return (
    <View style={{ gap: 12 }}>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
          {row.map((key, ki) => {
            if (key === '') {
              return <View key={ki} style={{ flex: 1, width: 72 }} />;
            }
            if (key === 'del') {
              return <KeyButton key={ki} label="del" onPress={handleDelete} isDelete />;
            }
            return <KeyButton key={ki} label={key} onPress={() => handlePress(key)} />;
          })}
        </View>
      ))}
    </View>
  );
}
