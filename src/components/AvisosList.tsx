import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Aviso } from '../utils/avisos';

export function AvisosList({ avisos }: { avisos: Aviso[] }) {
  const { palette } = useTheme();
  if (avisos.length === 0) return null;
  const estilos = {
    info: { icone: 'information-circle-outline', cor: palette.tealText },
    atencao: { icone: 'time-outline', cor: palette.warning },
    erro: { icone: 'alert-circle-outline', cor: palette.danger },
  } as const;
  return (
    <View style={styles.list}>
      {avisos.map(({ id, tipo, texto }) => (
        <View
          key={id}
          style={[
            styles.item,
            { backgroundColor: palette.card, borderColor: palette.border },
            { borderLeftColor: estilos[tipo].cor },
          ]}
        >
          <Ionicons name={estilos[tipo].icone} size={18} color={estilos[tipo].cor} />
          <Text style={[styles.texto, { color: palette.text }]}>{texto}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, marginBottom: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
  },
  texto: { flex: 1, fontSize: 13, lineHeight: 18 },
});
