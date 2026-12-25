import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface AlertaProps {
  texto: string;
  tipo?: 'erro' | 'sucesso';
}

// Caixa de feedback usada nos formulários. Sem texto, não ocupa espaço.
export function Alerta({ texto, tipo = 'erro' }: AlertaProps) {
  const { palette } = useTheme();
  if (!texto) return null;
  const erro = tipo === 'erro';
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.box,
        {
          backgroundColor: erro ? palette.dangerSoft : palette.successSoft,
          borderColor: erro ? palette.danger : palette.success,
        },
      ]}
    >
      <Text style={{ color: erro ? palette.danger : palette.success, fontSize: 13 }}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 12 },
});
