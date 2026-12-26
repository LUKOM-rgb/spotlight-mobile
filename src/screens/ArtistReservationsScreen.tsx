import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { listarReservas } from '../api/spotlight';
import { Alerta } from '../components/Alerta';
import { ReservasList } from '../components/ReservasList';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { RootStackParamList } from '../navigation/types';
import { Reserva } from '../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'ArtistReservations'>;

export function ArtistReservationsScreen({ route }: Props) {
  const { id_artista, artistName } = route.params;
  const { palette } = useTheme();

  const obter = useCallback(() => listarReservas({ id_artista }), [id_artista]);
  const { dados, erro, aCarregar, aAtualizar, atualizar } = useDados<Reserva[]>(
    obter,
    [],
    'Não foi possível carregar as reservas.',
  );

  return (
    <ScreenWrapper refreshing={aAtualizar} onRefresh={() => void atualizar()}>
      <Text style={[styles.heading, { color: palette.tealText }]}>
        Reservas de {artistName || `Artista #${id_artista}`}
      </Text>

      <Alerta texto={erro} />
      {aCarregar ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 28 }} />
      ) : (
        <ReservasList reservations={dados} />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 12,
  },
});
