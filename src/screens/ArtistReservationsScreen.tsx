import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text } from 'react-native';
import { listarReservas } from '../api/spotlight';
import { ReservasList } from '../components/ReservasList';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList } from '../navigation/types';
import { Reserva } from '../types/models';
import { mensagemDeErro } from '../utils/errors';

type Props = NativeStackScreenProps<RootStackParamList, 'ArtistReservations'>;

export function ArtistReservationsScreen({ route }: Props) {
  const { id_artista, artistName } = route.params;
  const { palette } = useTheme();

  const [reservations, setReservations] = useState<Reserva[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setReservations(await listarReservas({ id_artista }));
    } catch (err) {
      Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível carregar as reservas.'));
    } finally {
      setLoading(false);
    }
  }, [id_artista]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <ScreenWrapper refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={[styles.heading, { color: palette.tealText }]}>
        Reservas de {artistName || `Artista #${id_artista}`}
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 28 }} />
      ) : (
        <ReservasList reservations={reservations} />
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
