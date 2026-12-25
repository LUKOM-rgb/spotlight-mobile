import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  deixarDeSeguir,
  listarArtistas,
  listarCategorias,
  listarReservas,
  seguir,
} from '../api/spotlight';
import { AppHeader } from '../components/AppHeader';
import { Pagination } from '../components/Pagination';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SelectModal, SelectOption } from '../components/SelectModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { ArtistaLista, Categoria, Reserva } from '../types/models';
import { mensagemDeErro } from '../utils/errors';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Artistas'>,
  NativeStackScreenProps<RootStackParamList>
>;

type ArtistSort = 'followersDesc' | 'followersAsc' | 'nameAsc';

const ITEMS_PER_PAGE = 8;

export function ArtistasScreen({ navigation }: Props) {
  const { palette } = useTheme();
  const { user } = useAuth();

  const [artistsList, setArtistsList] = useState<ArtistaLista[]>([]);
  const [categoriesList, setCategoriesList] = useState<Categoria[]>([]);
  const [reservationsList, setReservationsList] = useState<Reserva[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<number | ''>('');
  const [sortBy, setSortBy] = useState<ArtistSort>('followersDesc');
  const [currentPage, setCurrentPage] = useState(1);

  const loadData = useCallback(async () => {
    try {
      const [artistas, categorias, reservas] = await Promise.all([
        listarArtistas(),
        listarCategorias(),
        listarReservas(),
      ]);
      setArtistsList(artistas);
      setCategoriesList(categorias);
      setReservationsList(reservas);
    } catch (err) {
      Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível carregar os artistas.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, sortBy]);

  const categoryOptions = useMemo<SelectOption<number | ''>[]>(
    () => [
      { label: 'Todas as Categorias', value: '' },
      ...categoriesList.map((c) => ({
        label: c.nome_categoria,
        value: c.categoria_id,
      })),
    ],
    [categoriesList],
  );

  const sortOptions: SelectOption<ArtistSort>[] = [
    { label: 'Mais Seguidores', value: 'followersDesc' },
    { label: 'Menos Seguidores', value: 'followersAsc' },
    { label: 'Nome (A-Z)', value: 'nameAsc' },
  ];

  const getCategoryName = (catId?: number) => {
    if (!catId) return 'N/A';
    const cat = categoriesList.find((c) => c.categoria_id === catId);
    return cat ? cat.nome_categoria : 'N/A';
  };

  const getReservationsCount = (artistaId: number) =>
    reservationsList.filter((r) => r.id_artista === artistaId).length;

  const processedArtists = useMemo(() => {
    let result = [...artistsList];

    if (selectedCategory !== '') {
      result = result.filter((artist) => artist.categoria_id === selectedCategory);
    }

    result.sort((a, b) => {
      if (sortBy === 'followersDesc') return b.total_seguidores - a.total_seguidores;
      if (sortBy === 'followersAsc') return a.total_seguidores - b.total_seguidores;
      return a.nome_utilizador.localeCompare(b.nome_utilizador);
    });

    return result;
  }, [artistsList, selectedCategory, sortBy]);

  const totalPages = Math.max(1, Math.ceil(processedArtists.length / ITEMS_PER_PAGE));

  const paginatedArtists = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return processedArtists.slice(start, start + ITEMS_PER_PAGE);
  }, [processedArtists, currentPage]);

  const handleToggleFollow = async (artist: ArtistaLista) => {
    const { id_artista, a_seguir } = artist;
    try {
      await (a_seguir ? deixarDeSeguir(id_artista) : seguir(id_artista));
      setArtistsList((prev) =>
        prev.map((item) =>
          item.id_artista === id_artista
            ? {
                ...item,
                a_seguir: !a_seguir,
                total_seguidores: item.total_seguidores + (a_seguir ? -1 : 1),
              }
            : item,
        ),
      );
    } catch (err) {
      Alert.alert('Erro', mensagemDeErro(err, 'Erro ao tentar seguir o artista.'));
    }
  };

  return (
    <ScreenWrapper refreshing={refreshing} onRefresh={onRefresh}>
      <AppHeader title="Artistas" subtitle={`${processedArtists.length} registados`} />

      <Text style={[styles.pageHeading, { color: palette.heading }]}>ARTISTAS</Text>

      <View
        style={[
          styles.filterCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.filterRow}>
          <View style={styles.filterCol}>
            <SelectModal
              label="Categoria"
              options={categoryOptions}
              selectedValue={selectedCategory}
              onSelect={setSelectedCategory}
              iconName="filter-outline"
            />
          </View>
          <View style={styles.filterCol}>
            <SelectModal
              label="Ordenar por"
              options={sortOptions}
              selectedValue={sortBy}
              onSelect={setSortBy}
              iconName="swap-vertical-outline"
            />
          </View>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 32 }} />
      ) : paginatedArtists.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={{ color: palette.textMuted, fontSize: 14 }}>
            Nenhum artista encontrado.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {paginatedArtists.map((artist) => {
            const followersCount = artist.total_seguidores;
            const following = artist.a_seguir;
            const isSelf = artist.id_artista === user?.id_artista;

            return (
              <View
                key={artist.id_utilizador}
                style={[
                  styles.artistCard,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={styles.artistLeft}>
                  <View style={[styles.avatar, { backgroundColor: palette.accentSoft }]}>
                    <Ionicons name="person" size={20} color={palette.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.artistName, { color: palette.text }]} numberOfLines={1}>
                      {artist.nome_utilizador}
                    </Text>
                    <Text style={[styles.artistCat, { color: palette.textMuted }]} numberOfLines={1}>
                      {getCategoryName(artist.categoria_id)} · {followersCount}{' '}
                      {followersCount === 1 ? 'seguidor' : 'seguidores'}
                    </Text>
                  </View>
                </View>

                <View style={styles.artistActions}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('ArtistReservations', {
                        id_artista: artist.id_artista,
                        artistName: artist.nome_utilizador,
                      })
                    }
                    accessibilityLabel={`Ver reservas de ${artist.nome_utilizador}`}
                    style={[styles.reservasBadge, { backgroundColor: palette.accentSoft }]}
                  >
                    <Ionicons name="calendar-outline" size={14} color={palette.tealText} />
                    <Text style={{ color: palette.tealText, fontWeight: '700', fontSize: 12 }}>
                      {getReservationsCount(artist.id_artista)}
                    </Text>
                  </Pressable>

                  {!isSelf ? (
                    <Pressable
                      onPress={() => handleToggleFollow(artist)}
                      accessibilityLabel={following ? 'Deixar de seguir' : 'Seguir'}
                      style={[
                        styles.followBtn,
                        {
                          backgroundColor: following ? palette.dangerSoft : palette.successSoft,
                        },
                      ]}
                    >
                      <Ionicons
                        name={following ? 'person-remove-outline' : 'person-add-outline'}
                        size={17}
                        color={following ? palette.danger : palette.success}
                      />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Pagination page={currentPage} total={totalPages} onChange={setCurrentPage} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  pageHeading: {
    fontSize: 22,
    fontWeight: '300',
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 14,
  },
  filterCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    paddingBottom: 0,
    marginBottom: 14,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterCol: {
    flex: 1,
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  list: {
    gap: 10,
  },
  artistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  artistLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistName: {
    fontSize: 15,
    fontWeight: '700',
  },
  artistCat: {
    fontSize: 12,
    marginTop: 2,
  },
  artistActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reservasBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  followBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
