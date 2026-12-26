import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface SegmentosProps<T extends string> {
  opcoes: { valor: T; label: string; total?: number }[];
  valor: T;
  onChange: (valor: T) => void;
}

export function Segmentos<T extends string>({ opcoes, valor, onChange }: SegmentosProps<T>) {
  const { palette } = useTheme();
  return (
    <View style={styles.row}>
      {opcoes.map((opcao) => {
        const ativo = opcao.valor === valor;
        return (
          <Pressable
            key={opcao.valor}
            onPress={() => onChange(opcao.valor)}
            accessibilityRole="button"
            accessibilityState={{ selected: ativo }}
            style={[
              styles.pill,
              {
                backgroundColor: ativo ? palette.action : palette.card,
                borderColor: ativo ? palette.action : palette.border,
              },
            ]}
          >
            <Text
              style={{ color: ativo ? '#FFFFFF' : palette.text, fontWeight: '700', fontSize: 12 }}
            >
              {opcao.label}
              {opcao.total === undefined ? '' : ` (${opcao.total})`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
});
