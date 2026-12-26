import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface BotaoAcaoProps {
  label: string;
  onPress: () => void;
  aGuardar?: boolean;
  disabled?: boolean;
}

export function BotaoAcao({ label, onPress, aGuardar = false, disabled = false }: BotaoAcaoProps) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={aGuardar || disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.btn,
        { backgroundColor: palette.action, opacity: aGuardar || disabled ? 0.5 : 1 },
      ]}
    >
      {aGuardar ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <Text style={styles.texto}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  texto: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
