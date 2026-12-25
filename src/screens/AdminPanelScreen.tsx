import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  atualizarEstadoOcorrencia,
  decidirLicenca,
  listarArtistas,
  listarCategorias,
  listarOcorrencias,
  listarReservas,
  listarUtilizadores,
  removerArtista,
  removerUtilizador,
} from '../api/spotlight';
import { Alerta } from '../components/Alerta';
import { FormField } from '../components/FormField';
import { FormModal } from '../components/FormModal';
import { GerirSpots } from '../components/GerirSpots';
import { Pagination } from '../components/Pagination';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SelectModal, SelectOption } from '../components/SelectModal';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList } from '../navigation/types';
import {
  ArtistaLista,
  Categoria,
  EstadoLicenca,
  Ocorrencia,
  OcorrenciaEstado,
  Reserva,
  UserRole,
  Utilizador,
} from '../types/models';
import { mensagemDeErro } from '../utils/errors';
import { formatDatePt } from '../utils/formatters';

type Props = NativeStackScreenProps<RootStackParamList, 'AdminPanel'>;
type AdminSection = 'ocorrencias' | 'reservas' | 'artistas' | 'utilizadores' | 'spots';
type ArtistSort = 'followersDesc' | 'followersAsc' | 'nameAsc';
type UserSort = 'dateDesc' | 'dateAsc' | 'nameAsc';

const ESTADO_OPTIONS: SelectOption<OcorrenciaEstado>[] = [
  { label: 'Pendente', value: 'pendente' },
  { label: 'Em Progresso', value: 'em progresso' },
  { label: 'Resolvida', value: 'resolvida' },
];

const LICENCA_OPTIONS: SelectOption<EstadoLicenca | ''>[] = [
  { label: 'Todas as licenças', value: '' },
  { label: 'Pendentes', value: 'pendente' },
  { label: 'Aprovadas', value: 'aprovada' },
  { label: 'Rejeitadas', value: 'rejeitada' },
  { label: 'Revogadas', value: 'revogada' },
];

export function AdminPanelScreen(_props: Props) {
  const { palette } = useTheme();
  const [section, setSection] = useState<AdminSection>('ocorrencias');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);

  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [artists, setArtists] = useState<ArtistaLista[]>([]);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [users, setUsers] = useState<Utilizador[]>([]);

  // Paginação e filtros
  const [reservasPage, setReservasPage] = useState(1);
  const [ocorrenciasPage, setOcorrenciasPage] = useState(1);
  const [artistsPage, setArtistsPage] = useState(1);
  const [usersPage, setUsersPage] = useState(1);

  const [artistCategoryFilter, setArtistCategoryFilter] = useState<number | ''>('');
  const [licencaFilter, setLicencaFilter] = useState<EstadoLicenca | ''>('');
  const [artistSortBy, setArtistSortBy] = useState<ArtistSort>('followersDesc');
  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | ''>('');
  const [userSortBy, setUserSortBy] = useState<UserSort>('dateDesc');

  // Edição de ocorrência
  const [editingOcorrencia, setEditingOcorrencia] = useState<Ocorrencia | null>(null);
  const [editingEstado, setEditingEstado] = useState<OcorrenciaEstado>('pendente');
  const [ocorrenciaFeedback, setOcorrenciaFeedback] = useState('');
  const [ocorrenciaError, setOcorrenciaError] = useState('');

  // Decisão sobre uma licença que exige motivo
  const [decisao, setDecisao] = useState<{
    artist: ArtistaLista;
    estado: 'rejeitada' | 'revogada';
  } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [licencaFeedback, setLicencaFeedback] = useState('');
  const [licencaError, setLicencaError] = useState('');

  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoadError('');
      const [novasOcorrencias, novasReservas, artistas, categorias, utilizadores] =
        await Promise.all([
          listarOcorrencias(),
          listarReservas(),
          listarArtistas(),
          listarCategorias(),
          listarUtilizadores(),
        ]);
      setOcorrencias(novasOcorrencias);
      setReservas(novasReservas);
      setArtists(artistas);
      setCategories(categorias);
      setUsers(utilizadores);
    } catch (err) {
      setLoadError(mensagemDeErro(err, 'Erro ao carregar os dados de administração.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    // Os spots têm os seus próprios dados: a nova chave volta a carregá-los.
    setRefreshCount((n) => n + 1);
    await loadAll();
    setRefreshing(false);
  };

  useEffect(() => {
    setArtistsPage(1);
  }, [artistCategoryFilter, licencaFilter, artistSortBy]);

  useEffect(() => {
    setUsersPage(1);
  }, [userRoleFilter, userSortBy]);

  const getArtistName = (artistaId: number) =>
    artists.find((a) => a.id_artista === artistaId)?.nome_utilizador ?? `Artista #${artistaId}`;

  const getCategoryName = (catId?: number) =>
    categories.find((c) => c.categoria_id === catId)?.nome_categoria ?? `ID: ${catId ?? 'N/A'}`;

  const handleSaveOcorrenciaEstado = async () => {
    if (!editingOcorrencia) return;
    try {
      setSubmitting(true);
      setOcorrenciaError('');
      await atualizarEstadoOcorrencia(editingOcorrencia.id_ocorrencia, editingEstado);
      setOcorrencias((prev) =>
        prev.map((o) =>
          o.id_ocorrencia === editingOcorrencia.id_ocorrencia
            ? { ...o, estado_ocorrencia: editingEstado }
            : o,
        ),
      );
      setEditingOcorrencia(null);
      setOcorrenciaFeedback('Estado atualizado com sucesso!');
      setTimeout(() => setOcorrenciaFeedback(''), 3000);
    } catch (err) {
      setOcorrenciaError(mensagemDeErro(err, 'Erro ao atualizar estado.'));
    } finally {
      setSubmitting(false);
    }
  };

  const aplicarDecisao = async (
    artist: ArtistaLista,
    estado: EstadoLicenca,
    motivoDecisao?: string,
  ) => {
    setLicencaError('');
    setLicencaFeedback('');
    setSubmitting(true);
    try {
      await decidirLicenca(artist.id_artista, estado, motivoDecisao);
      setArtists((prev) =>
        prev.map((a) =>
          a.id_artista === artist.id_artista ? { ...a, estado_licenca: estado } : a,
        ),
      );
      setDecisao(null);
      setLicencaFeedback(`Licença de ${artist.nome_utilizador}: ${estado}.`);
    } catch (err) {
      setLicencaError(mensagemDeErro(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteArtist = (artist: ArtistaLista) => {
    Alert.alert(
      'Remover Artista',
      `Tem a certeza que deseja remover ${artist.nome_utilizador} da plataforma?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await removerArtista(artist.id_artista);
              // A conta volta a "utilizador" e as reservas desaparecem: recarrega tudo.
              await loadAll();
            } catch (err) {
              Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível remover o artista.'));
            }
          },
        },
      ],
    );
  };

  const handleDeleteUser = (target: Utilizador) => {
    Alert.alert(
      'Remover Utilizador',
      `Tem a certeza que deseja remover ${target.nome_utilizador}? Esta ação é irreversível.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await removerUtilizador(target.id_utilizador);
              await loadAll();
            } catch (err) {
              Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível remover o utilizador.'));
            }
          },
        },
      ],
    );
  };

  // Dados processados + paginação
  const processedArtists = useMemo(() => {
    let list = [...artists];
    if (artistCategoryFilter !== '') {
      list = list.filter((a) => a.categoria_id === artistCategoryFilter);
    }
    if (licencaFilter !== '') {
      list = list.filter((a) => a.estado_licenca === licencaFilter);
    }
    list.sort((a, b) => {
      if (artistSortBy === 'followersDesc') return b.total_seguidores - a.total_seguidores;
      if (artistSortBy === 'followersAsc') return a.total_seguidores - b.total_seguidores;
      return a.nome_utilizador.localeCompare(b.nome_utilizador);
    });
    return list;
  }, [artists, artistCategoryFilter, licencaFilter, artistSortBy]);

  const processedUsers = useMemo(() => {
    let list = [...users];
    if (userRoleFilter !== '') {
      list = list.filter((u) => u.tipo === userRoleFilter);
    }
    list.sort((a, b) => {
      if (userSortBy === 'nameAsc') return a.nome_utilizador.localeCompare(b.nome_utilizador);
      const tA = new Date(a.data_registo).getTime();
      const tB = new Date(b.data_registo).getTime();
      return userSortBy === 'dateDesc' ? tB - tA : tA - tB;
    });
    return list;
  }, [users, userRoleFilter, userSortBy]);

  const paginatedOcorrencias = ocorrencias.slice((ocorrenciasPage - 1) * 5, ocorrenciasPage * 5);
  const ocorrenciasTotalPages = Math.max(1, Math.ceil(ocorrencias.length / 5));

  const paginatedReservas = reservas.slice((reservasPage - 1) * 9, reservasPage * 9);
  const reservasTotalPages = Math.max(1, Math.ceil(reservas.length / 9));

  const paginatedArtists = processedArtists.slice((artistsPage - 1) * 5, artistsPage * 5);
  const artistsTotalPages = Math.max(1, Math.ceil(processedArtists.length / 5));

  const paginatedUsers = processedUsers.slice((usersPage - 1) * 5, usersPage * 5);
  const usersTotalPages = Math.max(1, Math.ceil(processedUsers.length / 5));

  const sections: { key: AdminSection; label: string; count?: number }[] = [
    { key: 'ocorrencias', label: 'Ocorrências', count: ocorrencias.length },
    { key: 'reservas', label: 'Reservas', count: reservas.length },
    { key: 'artistas', label: 'Artistas', count: artists.length },
    { key: 'utilizadores', label: 'Utilizadores', count: users.length },
    { key: 'spots', label: 'Spots e regras' },
  ];

  return (
    <ScreenWrapper refreshing={refreshing} onRefresh={onRefresh}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {sections.map((s) => {
          const active = section === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => setSection(s.key)}
              style={[
                styles.sectionTab,
                {
                  backgroundColor: active ? palette.action : palette.card,
                  borderColor: active ? palette.action : palette.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : palette.text,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {s.label}
                {s.count === undefined ? '' : ` (${s.count})`}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Alerta texto={loadError} />

      {loading ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 32 }} />
      ) : null}

      {/* OCORRÊNCIAS */}
      {!loading && section === 'ocorrencias' ? (
        <View style={styles.sectionBody}>
          <Alerta texto={ocorrenciaFeedback} tipo="sucesso" />

          {paginatedOcorrencias.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhuma ocorrência registada.
            </Text>
          ) : (
            paginatedOcorrencias.map((oc) => {
              const badgeColor =
                oc.estado_ocorrencia === 'resolvida'
                  ? palette.success
                  : oc.estado_ocorrencia === 'em progresso'
                    ? palette.warning
                    : palette.danger;
              const badgeBg =
                oc.estado_ocorrencia === 'resolvida'
                  ? palette.successSoft
                  : oc.estado_ocorrencia === 'em progresso'
                    ? palette.warningSoft
                    : palette.dangerSoft;

              return (
                <View
                  key={oc.id_ocorrencia}
                  style={[
                    styles.itemCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: palette.text }]}>
                        {oc.descricao_ocorrencia || 'Sem descrição'}
                      </Text>
                      <Text style={[styles.itemAccent, { color: palette.tealText }]}>
                        Local: {oc.local_ocorrencia}
                      </Text>
                      <Text style={[styles.itemSub, { color: palette.textMuted }]}>
                        {oc.data_ocorrencia} @ {oc.hora_ocorrencia}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setOcorrenciaError('');
                        setEditingOcorrencia(oc);
                        setEditingEstado(oc.estado_ocorrencia);
                      }}
                      style={[styles.iconBtn, { backgroundColor: palette.surfaceMuted }]}
                    >
                      <Ionicons name="pencil-outline" size={16} color={palette.primary} />
                    </Pressable>
                  </View>

                  <View style={styles.badgeRow}>
                    <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                      <Text style={{ color: badgeColor, fontSize: 11, fontWeight: '700' }}>
                        {oc.estado_ocorrencia.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
          <Pagination page={ocorrenciasPage} total={ocorrenciasTotalPages} onChange={setOcorrenciasPage} />
        </View>
      ) : null}

      {/* RESERVAS */}
      {!loading && section === 'reservas' ? (
        <View style={styles.sectionBody}>
          {paginatedReservas.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhuma reserva encontrada de momento.
            </Text>
          ) : (
            paginatedReservas.map((r) => (
              <View
                key={r.id_reserva}
                style={[styles.reservaCard, { backgroundColor: palette.action }]}
              >
                <Text style={styles.reservaArtist}>{getArtistName(r.id_artista)}</Text>
                <Text style={styles.reservaMeta}>
                  {r.spot_local} · {formatDatePt(r.data_evento)} (
                  {r.hora_inicio.slice(0, 5)} - {r.hora_fim.slice(0, 5)})
                </Text>
              </View>
            ))
          )}
          <Pagination page={reservasPage} total={reservasTotalPages} onChange={setReservasPage} />
        </View>
      ) : null}

      {/* ARTISTAS */}
      {!loading && section === 'artistas' ? (
        <View style={styles.sectionBody}>
          <View
            style={[
              styles.filterCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <SelectModal
              label="Categoria"
              options={[
                { label: 'Todas as Categorias', value: '' as const },
                ...categories.map((c) => ({
                  label: c.nome_categoria,
                  value: c.categoria_id,
                })),
              ]}
              selectedValue={artistCategoryFilter}
              onSelect={setArtistCategoryFilter}
            />
            <SelectModal
              label="Estado da licença"
              options={LICENCA_OPTIONS}
              selectedValue={licencaFilter}
              onSelect={setLicencaFilter}
            />
            <SelectModal
              label="Ordenação"
              options={[
                { label: 'Mais Seguidores', value: 'followersDesc' as const },
                { label: 'Menos Seguidores', value: 'followersAsc' as const },
                { label: 'Nome (A-Z)', value: 'nameAsc' as const },
              ]}
              selectedValue={artistSortBy}
              onSelect={setArtistSortBy}
            />
          </View>

          <Alerta texto={licencaFeedback} tipo="sucesso" />
          <Alerta texto={decisao ? '' : licencaError} />

          {paginatedArtists.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhum artista registado.
            </Text>
          ) : (
            paginatedArtists.map((artist) => {
              const estado = artist.estado_licenca;
              const cor =
                estado === 'aprovada'
                  ? palette.success
                  : estado === 'pendente'
                    ? palette.warning
                    : palette.danger;
              return (
                <View
                  key={artist.id_utilizador}
                  style={[
                    styles.itemCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: palette.text }]}>
                        {artist.nome_utilizador}
                      </Text>
                      <Text style={[styles.itemAccent, { color: palette.tealText }]}>
                        Licença: {artist.numero_licenca ?? 'N/A'} ·{' '}
                        {getCategoryName(artist.categoria_id)}
                      </Text>
                      <Text style={[styles.itemSub, { color: palette.textMuted }]}>
                        Validade: {formatDatePt(artist.validade_licenca)} · Seguidores:{' '}
                        {artist.total_seguidores}
                      </Text>
                    </View>
                    {estado !== 'aprovada' ? (
                      <Pressable
                        onPress={() => void aplicarDecisao(artist, 'aprovada')}
                        disabled={submitting}
                        accessibilityLabel={`Aprovar licença de ${artist.nome_utilizador}`}
                        style={[styles.iconBtn, { backgroundColor: palette.successSoft }]}
                      >
                        <Ionicons name="checkmark" size={18} color={palette.success} />
                      </Pressable>
                    ) : null}
                    {estado === 'pendente' || estado === 'aprovada' ? (
                      <Pressable
                        onPress={() => {
                          setMotivo('');
                          setLicencaError('');
                          setDecisao({
                            artist,
                            estado: estado === 'pendente' ? 'rejeitada' : 'revogada',
                          });
                        }}
                        accessibilityLabel={`${estado === 'pendente' ? 'Rejeitar' : 'Revogar'} licença de ${artist.nome_utilizador}`}
                        style={[styles.iconBtn, { backgroundColor: palette.warningSoft }]}
                      >
                        <Ionicons name="ban-outline" size={16} color={palette.warning} />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => handleDeleteArtist(artist)}
                      accessibilityLabel={`Remover artista ${artist.nome_utilizador}`}
                      style={[styles.iconBtn, { backgroundColor: palette.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={palette.danger} />
                    </Pressable>
                  </View>
                  <View style={styles.badgeRow}>
                    <Text style={{ color: cor, fontSize: 11, fontWeight: '700' }}>
                      LICENÇA {estado.toUpperCase()}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
          <Pagination page={artistsPage} total={artistsTotalPages} onChange={setArtistsPage} />
        </View>
      ) : null}

      {/* UTILIZADORES */}
      {!loading && section === 'utilizadores' ? (
        <View style={styles.sectionBody}>
          <View
            style={[
              styles.filterCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <SelectModal
              label="Cargo"
              options={[
                { label: 'Todos os Cargos', value: '' as const },
                { label: 'Admin', value: 'admin' as const },
                { label: 'Artista', value: 'artista' as const },
                { label: 'Utilizador', value: 'utilizador' as const },
              ]}
              selectedValue={userRoleFilter}
              onSelect={setUserRoleFilter}
            />
            <SelectModal
              label="Ordenação"
              options={[
                { label: 'Mais Recentes', value: 'dateDesc' as const },
                { label: 'Mais Antigos', value: 'dateAsc' as const },
                { label: 'Nome (A-Z)', value: 'nameAsc' as const },
              ]}
              selectedValue={userSortBy}
              onSelect={setUserSortBy}
            />
          </View>

          {paginatedUsers.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhum utilizador registado.
            </Text>
          ) : (
            paginatedUsers.map((u) => (
              <View
                key={u.id_utilizador}
                style={[
                  styles.itemCard,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: palette.text }]}>
                      {u.nome_utilizador}
                    </Text>
                    <Text style={[styles.itemSub, { color: palette.textSecondary }]}>
                      {u.email}
                    </Text>
                    <Text style={[styles.itemSub, { color: palette.textMuted }]}>
                      Tel: {u.numero_telemovel || 'N/A'} · Registo: {formatDatePt(u.data_registo)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleDeleteUser(u)}
                    style={[styles.iconBtn, { backgroundColor: palette.dangerSoft }]}
                  >
                    <Ionicons name="trash-outline" size={16} color={palette.danger} />
                  </Pressable>
                </View>

                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor:
                          u.tipo === 'admin'
                            ? palette.dangerSoft
                            : u.tipo === 'artista'
                              ? palette.warningSoft
                              : palette.surfaceMuted,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          u.tipo === 'admin'
                            ? palette.danger
                            : u.tipo === 'artista'
                              ? palette.warning
                              : palette.textSecondary,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {u.tipo.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
          <Pagination page={usersPage} total={usersTotalPages} onChange={setUsersPage} />
        </View>
      ) : null}

      {/* SPOTS */}
      {section === 'spots' ? <GerirSpots key={refreshCount} categorias={categories} /> : null}

      <FormModal
        visible={Boolean(editingOcorrencia)}
        title={`ESTADO DA OCORRÊNCIA #${editingOcorrencia?.id_ocorrencia ?? ''}`}
        error={ocorrenciaError}
        submitting={submitting}
        confirmLabel="Guardar"
        onConfirm={handleSaveOcorrenciaEstado}
        onClose={() => setEditingOcorrencia(null)}
      >
        <SelectModal
          label="Novo Estado"
          options={ESTADO_OPTIONS}
          selectedValue={editingEstado}
          onSelect={setEditingEstado}
        />
      </FormModal>

      <FormModal
        visible={Boolean(decisao)}
        title={decisao?.estado === 'revogada' ? 'REVOGAR LICENÇA' : 'REJEITAR LICENÇA'}
        error={licencaError}
        submitting={submitting}
        confirmLabel={decisao?.estado === 'revogada' ? 'Revogar' : 'Rejeitar'}
        danger
        onConfirm={() => {
          if (!decisao) return;
          if (!motivo.trim()) {
            setLicencaError('O motivo é obrigatório.');
            return;
          }
          void aplicarDecisao(decisao.artist, decisao.estado, motivo.trim());
        }}
        onClose={() => {
          setLicencaError('');
          setDecisao(null);
        }}
      >
        <FormField
          label={`Motivo para a licença de ${decisao?.artist.nome_utilizador ?? ''} ficar ${decisao?.estado ?? ''}`}
          value={motivo}
          onChangeText={setMotivo}
          maxLength={255}
        />
      </FormModal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    gap: 8,
    paddingBottom: 14,
  },
  sectionTab: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  sectionBody: {
    gap: 10,
  },
  empty: {
    textAlign: 'center',
    padding: 24,
    fontSize: 14,
  },
  filterCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    paddingBottom: 0,
  },
  itemCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  itemAccent: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  itemSub: {
    fontSize: 12,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  reservaCard: {
    borderRadius: 14,
    padding: 14,
  },
  reservaArtist: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  reservaMeta: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 4,
  },
});
