import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { listarArtistas, listarReservas, listarSpots } from '../api/spotlight';
import { Alerta } from '../components/Alerta';
import { AppHeader } from '../components/AppHeader';
import { OccupancyChart } from '../components/OccupancyChart';
import { ReservasList } from '../components/ReservasList';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SpotMapCard } from '../components/SpotMapCard';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { MainTabParamList } from '../navigation/types';
import { Reserva, Spot } from '../types/models';

type Props = BottomTabScreenProps<MainTabParamList, 'Spots'>;

export function SpotsScreen({ navigation, route }: Props) {
  const { palette } = useTheme();
  const { user, fetchUser } = useAuth();
  const isAdmin = user?.tipo === 'admin';
  const idArtista = user?.id_artista;
  const [selectedTab, setSelectedTab] = useState<'map' | 'reservations'>('map');
  const [selectedSpotId, setSelectedSpotId] = useState<number | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);

  const obterReservas = useCallback(async (): Promise<Reserva[]> => {
    if (isAdmin) {
      const [todas, artistas] = await Promise.all([
        listarReservas({}, { canceladas: true }),
        listarArtistas(),
      ]);
      const nomes = new Map(artistas.map((a) => [a.id_artista, a.nome_utilizador]));
      return todas.map((r) => ({ ...r, nome_artista: nomes.get(r.id_artista) }));
    }
    return idArtista ? listarReservas({ id_artista: idArtista }, { canceladas: true }) : [];
  }, [isAdmin, idArtista]);

  const reservas = useDados<Reserva[]>(
    obterReservas,
    [],
    'Não foi possível carregar as reservas.',
  );
  const spots = useDados<Spot[]>(listarSpots, [], 'Não foi possível carregar os spots.');

  // A Autarquia pode ter decidido a licença entretanto.
  useFocusEffect(
    useCallback(() => {
      void fetchUser();
    }, [fetchUser]),
  );

  // Spot escolhido no mapa do Início.
  const idPedido = route.params?.id_spot;
  useFocusEffect(
    useCallback(() => {
      if (!idPedido) return;
      setSelectedSpotId(idPedido);
      setSelectedTab('map');
      navigation.setParams({ id_spot: undefined });
    }, [idPedido, navigation]),
  );

  const onRefresh = () => {
    // A ocupação tem os seus próprios dados: a nova chave volta a carregá-la.
    setRefreshCount((n) => n + 1);
    void Promise.all([reservas.atualizar(), spots.atualizar(), fetchUser()]);
  };

  return (
    <ScreenWrapper refreshing={reservas.aAtualizar || spots.aAtualizar} onRefresh={onRefresh}>
      <AppHeader title="Spots & Reservas" />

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
            void reservas.recarregar();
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
          <SpotMapCard
            spots={spots.dados}
            loading={spots.aCarregar}
            error={spots.erro}
            selectedId={selectedSpotId}
            onSpotSelected={setSelectedSpotId}
          />
          {selectedSpotId ? (
            <OccupancyChart
              key={refreshCount}
              spotId={selectedSpotId}
              onReservationCreated={() => void reservas.recarregar()}
            />
          ) : null}
        </View>
      ) : reservas.aCarregar ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 28 }} />
      ) : (
        <>
          <Alerta texto={reservas.erro} />
          <ReservasList
            reservations={reservas.dados}
            canManage
            onUpdated={() => void reservas.recarregar()}
          />
        </>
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
