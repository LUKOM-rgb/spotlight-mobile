import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { OcorrenciaEstado } from '../types/models';

export function EstadoOcorrenciaBadge({ estado }: { estado: OcorrenciaEstado }) {
  const { palette } = useTheme();
  const cores = {
    pendente: { cor: palette.danger, fundo: palette.dangerSoft },
    'em progresso': { cor: palette.warning, fundo: palette.warningSoft },
    resolvida: { cor: palette.success, fundo: palette.successSoft },
  }[estado];
  return (
    <View style={[styles.badge, { backgroundColor: cores.fundo }]}>
      <Text style={{ color: cores.cor, fontSize: 11, fontWeight: '700' }}>
        {estado.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
