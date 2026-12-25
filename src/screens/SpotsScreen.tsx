import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { listarArtistas, listarReservas, listarSpots } from '../api/spotlight';
import { AppHeader } from '../components/AppHeader';
import { OccupancyChart } from '../components/OccupancyChart';
import { ReservasList } from '../components/ReservasList';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SpotMapCard } from '../components/SpotMapCard';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MainTabParamList } from '../navigation/types';
import { Reserva, Spot } from '../types/models';
import { mensagemDeErro } from '../utils/errors';

type Props = BottomTabScreenProps<MainTabParamList, 'Spots'>;

export function SpotsScreen(_props: Props) {
  const { palette } = useTheme();
  const { user } = useAuth();
  const isAdmin = user?.tipo === 'admin';
  const idArtista = user?.id_artista;
  const [selectedTab, setSelectedTab] = useState<'map' | 'reservations'>('map');
  const [selectedSpotId, setSelectedSpotId] = useState<number | null>(null);
  const [reservations, setReservations] = useState<Reserva[]>([]);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [loadingReservas, setLoadingReservas] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadReservations = useCallback(async () => {
    try {
      setLoadingReservas(true);
      if (isAdmin) {
        // A Autarquia vê todas as reservas, com o nome do artista.
        const [todas, artistas] = await Promise.all([listarReservas(), listarArtistas()]);
        const nomes = new Map(artistas.map((a) => [a.id_artista, a.nome_utilizador]));
        setReservations(todas.map((r) => ({ ...r, nome_artista: nomes.get(r.id_artista) })));
      } else if (idArtista) {
        setReservations(await listarReservas({ id_artista: idArtista }));
      }
    } catch (err) {
      Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível carregar as reservas.'));
    } finally {
      setLoadingReservas(false);
    }
  }, [isAdmin, idArtista]);

  const loadSpots = useCallback(async () => {
    try {
      setSpots(await listarSpots());
    } catch (err) {
      Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível carregar os spots.'));
    }
  }, []);

  useEffect(() => {
    void Promise.all([loadReservations(), loadSpots()]);
  }, [loadReservations, loadSpots]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadReservations(), loadSpots()]);
    setRefreshing(false);
  };

  return (
    <ScreenWrapper refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader title="Spots & Reservas" />

      {/* Sub-tabs */}
      <View style={[styles.tabBar, { borderBottomColor: palette.border }]}>
        <Pressable
          onPress={() => setSelectedTab('map')}
          style={[
            styles.tabBtn,
            selectedTab === 'map' && { borderBottomColor: palette.action, borderBottomWidth: 2 },
          ]}
        >
          <Text
            style={[
              styles.tabLabel,
              { color: selectedTab === 'map' ? palette.tealText : palette.textMuted },
            ]}
          >
            Spot Map
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setSelectedTab('reservations');
            void loadReservations();
          }}
          style={[
            styles.tabBtn,
            selectedTab === 'reservations' && {
              borderBottomColor: palette.action,
              borderBottomWidth: 2,
            },
          ]}
        >
          <Text
            style={[
              styles.tabLabel,
              { color: selectedTab === 'reservations' ? palette.tealText : palette.textMuted },
            ]}
          >
            {isAdmin ? 'Reservas' : 'My Reservations'}
          </Text>
        </Pressable>
      </View>

      {selectedTab === 'map' ? (
        <View>
          <SpotMapCard spotsOverride={spots} onSpotSelected={setSelectedSpotId} />
          <OccupancyChart
            selectedSpotId={selectedSpotId}
            onReservationCreated={loadReservations}
          />
        </View>
      ) : loadingReservas ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 28 }} />
      ) : (
        <ReservasList
          reservations={reservations}
          canManage
          onUpdated={loadReservations}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  tabBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: -1,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});
