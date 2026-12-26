import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { minutesToTime } from '../utils/formatters';
import { Bloco, Intervalo } from '../utils/regras';

interface HorarioPickerProps {
  blocos: Bloco[];
  selecao: Intervalo | null;
  onPress: (inicio: number) => void;
}

export function HorarioPicker({ blocos, selecao, onPress }: HorarioPickerProps) {
  const { palette } = useTheme();
  return (
    <View style={styles.grid}>
      {blocos.map(({ inicio, ocupado, disponivel }) => {
        const escolhido = selecao && inicio >= selecao.inicio && inicio < selecao.fim;
        const hora = minutesToTime(inicio);
        const estado = ocupado ? 'ocupado' : disponivel ? 'livre' : 'indisponível';
        return (
          <Pressable
            key={inicio}
            onPress={() => onPress(inicio)}
            disabled={!disponivel}
            accessibilityRole="button"
            accessibilityLabel={`${hora}, ${estado}`}
            accessibilityState={{ selected: Boolean(escolhido), disabled: !disponivel }}
            style={[
              styles.bloco,
              {
                backgroundColor: escolhido
                  ? palette.action
                  : ocupado
                    ? palette.dangerSoft
                    : palette.surfaceMuted,
                borderColor: escolhido ? palette.action : palette.border,
                opacity: disponivel || ocupado ? 1 : 0.45,
              },
            ]}
          >
            <Text
              style={{
                color: escolhido ? '#FFFFFF' : ocupado ? palette.danger : palette.text,
                fontSize: 13,
                fontWeight: '600',
                textDecorationLine: ocupado ? 'line-through' : 'none',
              }}
            >
              {hora}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  bloco: {
    minWidth: 62,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
});
