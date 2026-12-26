import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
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
  removerOcorrencia,
  removerUtilizador,
} from '../api/spotlight';
import { AdminResumo } from '../components/admin/AdminResumo';
import { GerirCategorias } from '../components/admin/GerirCategorias';
import { Alerta } from '../components/Alerta';
import { EstadoOcorrenciaBadge } from '../components/EstadoOcorrenciaBadge';
import { FormField } from '../components/FormField';
import { FormModal } from '../components/FormModal';
import { GerirSpots } from '../components/GerirSpots';
import { Pagination } from '../components/Pagination';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SelectModal, SelectOption } from '../components/SelectModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { usePaginacao } from '../hooks/usePaginacao';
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
type AdminSection =
  | 'ocorrencias'
  | 'reservas'
  | 'artistas'
  | 'utilizadores'
  | 'spots'
  | 'categorias'
  | 'resumo';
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

const FILTRO_ESTADO_OPTIONS: SelectOption<OcorrenciaEstado | ''>[] = [
  { label: 'Todos os estados', value: '' },
  ...ESTADO_OPTIONS,
];

const VAZIO = {
  ocorrencias: [] as Ocorrencia[],
  reservas: [] as Reserva[],
  artistas: [] as ArtistaLista[],
  categorias: [] as Categoria[],
  utilizadores: [] as Utilizador[],
};

async function obterDados(): Promise<typeof VAZIO> {
  const [ocorrencias, reservas, artistas, categorias, utilizadores] = await Promise.all([
    listarOcorrencias(),
    listarReservas({}, { canceladas: true }),
    listarArtistas(),
    listarCategorias({ inativas: true }),
    listarUtilizadores(),
  ]);
  return { ocorrencias, reservas, artistas, categorias, utilizadores };
}

export function AdminPanelScreen(_props: Props) {
  const { palette } = useTheme();
  const [section, setSection] = useState<AdminSection>('ocorrencias');
  const [refreshCount, setRefreshCount] = useState(0);

  const { user } = useAuth();
  const { dados, setDados, erro, aCarregar, aAtualizar, recarregar, atualizar } = useDados(
    obterDados,
    VAZIO,
    'Erro ao carregar os dados de administração.',
  );
  const { ocorrencias, artistas: artists, categorias: categories, utilizadores: users } = dados;
  const reservas = useMemo(
    () => dados.reservas.filter((r) => r.estado === 'ativa'),
    [dados.reservas],
  );

  const [estadoFilter, setEstadoFilter] = useState<OcorrenciaEstado | ''>('');
  const [artistCategoryFilter, setArtistCategoryFilter] = useState<number | ''>('');
  const [licencaFilter, setLicencaFilter] = useState<EstadoLicenca | ''>('');
  const [artistSortBy, setArtistSortBy] = useState<ArtistSort>('followersDesc');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<UserRole | ''>('');
  const [userSortBy, setUserSortBy] = useState<UserSort>('dateDesc');

  const [editingOcorrencia, setEditingOcorrencia] = useState<Ocorrencia | null>(null);
  const [editingEstado, setEditingEstado] = useState<OcorrenciaEstado>('pendente');
  const [ocorrenciaFeedback, setOcorrenciaFeedback] = useState('');
  const [ocorrenciaError, setOcorrenciaError] = useState('');

  const [decisao, setDecisao] = useState<{
    artist: ArtistaLista;
    estado: 'rejeitada' | 'revogada';
  } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [licencaFeedback, setLicencaFeedback] = useState('');
  const [licencaError, setLicencaError] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const onRefresh = () => {
    // Os spots têm os seus próprios dados: a nova chave volta a carregá-los.
    setRefreshCount((n) => n + 1);
    void atualizar();
  };

  const getArtistName = (artistaId: number) =>
    artists.find((a) => a.id_artista === artistaId)?.nome_utilizador ?? `Artista #${artistaId}`;

  const getUserName = (id: number) =>
    users.find((u) => u.id_utilizador === id)?.nome_utilizador ?? `Utilizador #${id}`;

  const getCategoryName = (catId?: number) =>
    categories.find((c) => c.categoria_id === catId)?.nome_categoria ?? `ID: ${catId ?? 'N/A'}`;

  const handleSaveOcorrenciaEstado = async () => {
    if (!editingOcorrencia) return;
    try {
      setSubmitting(true);
      setOcorrenciaError('');
      await atualizarEstadoOcorrencia(editingOcorrencia.id_ocorrencia, editingEstado);
      setDados((prev) => ({
        ...prev,
        ocorrencias: prev.ocorrencias.map((o) =>
          o.id_ocorrencia === editingOcorrencia.id_ocorrencia
            ? { ...o, estado_ocorrencia: editingEstado }
            : o,
        ),
      }));
      setEditingOcorrencia(null);
      setOcorrenciaFeedback('Estado atualizado com sucesso!');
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
      setDados((prev) => ({
        ...prev,
        artistas: prev.artistas.map((a) =>
          a.id_artista === artist.id_artista ? { ...a, estado_licenca: estado } : a,
        ),
      }));
      setDecisao(null);
      setLicencaFeedback(`Licença de ${artist.nome_utilizador}: ${estado}.`);
    } catch (err) {
      setLicencaError(mensagemDeErro(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOcorrencia = (ocorrencia: Ocorrencia) => {
    Alert.alert(
      'Remover Ocorrência',
      `Remover a ocorrência #${ocorrencia.id_ocorrencia}? Esta ação é irreversível.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await removerOcorrencia(ocorrencia.id_ocorrencia);
              await recarregar();
              setOcorrenciaFeedback('Ocorrência removida.');
            } catch (err) {
              Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível remover a ocorrência.'));
            }
          },
        },
      ],
    );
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
              await recarregar();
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
              await recarregar();
            } catch (err) {
              Alert.alert('Erro', mensagemDeErro(err, 'Não foi possível remover o utilizador.'));
            }
          },
        },
      ],
    );
  };

  const processedOcorrencias = useMemo(
    () => ocorrencias.filter((o) => !estadoFilter || o.estado_ocorrencia === estadoFilter),
    [ocorrencias, estadoFilter],
  );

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
    const termo = userSearch.trim().toLowerCase();
    let list = users.filter((u) =>
      `${u.nome_utilizador} ${u.email}`.toLowerCase().includes(termo),
    );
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
  }, [users, userSearch, userRoleFilter, userSortBy]);

  const paginaOcorrencias = usePaginacao(processedOcorrencias, 5);
  const paginaReservas = usePaginacao(reservas, 9);
  const paginaArtistas = usePaginacao(processedArtists, 5);
  const paginaUtilizadores = usePaginacao(processedUsers, 5);

  const sections: { key: AdminSection; label: string; count?: number }[] = [
    { key: 'ocorrencias', label: 'Ocorrências', count: ocorrencias.length },
    { key: 'reservas', label: 'Reservas', count: reservas.length },
    { key: 'artistas', label: 'Artistas', count: artists.length },
    { key: 'utilizadores', label: 'Utilizadores', count: users.length },
    { key: 'spots', label: 'Spots e regras' },
    { key: 'categorias', label: 'Categorias', count: categories.length },
    { key: 'resumo', label: 'Resumo' },
  ];

  return (
    <ScreenWrapper refreshing={aAtualizar} onRefresh={onRefresh}>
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

      <Alerta texto={erro} />

      {aCarregar ? (
        <ActivityIndicator size="large" color={palette.primary} style={{ marginTop: 32 }} />
      ) : null}

      {!aCarregar && section === 'ocorrencias' ? (
        <View style={styles.sectionBody}>
          <View
            style={[
              styles.filterCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <SelectModal
              label="Estado da ocorrência"
              options={FILTRO_ESTADO_OPTIONS}
              selectedValue={estadoFilter}
              onSelect={(valor) => {
                setEstadoFilter(valor);
                paginaOcorrencias.setPagina(1);
              }}
            />
          </View>
          <Alerta texto={ocorrenciaFeedback} tipo="sucesso" />

          {paginaOcorrencias.itens.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhuma ocorrência registada.
            </Text>
          ) : (
            paginaOcorrencias.itens.map((oc) => {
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
                        {formatDatePt(oc.data_ocorrencia)} às {oc.hora_ocorrencia.slice(0, 5)} ·{' '}
                        {getUserName(oc.id_utilizador)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setOcorrenciaError('');
                        setOcorrenciaFeedback('');
                        setEditingOcorrencia(oc);
                        setEditingEstado(oc.estado_ocorrencia);
                      }}
                      accessibilityLabel={`Mudar estado da ocorrência ${oc.id_ocorrencia}`}
                      style={[styles.iconBtn, { backgroundColor: palette.surfaceMuted }]}
                    >
                      <Ionicons name="pencil-outline" size={16} color={palette.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteOcorrencia(oc)}
                      accessibilityLabel={`Remover ocorrência ${oc.id_ocorrencia}`}
                      style={[styles.iconBtn, { backgroundColor: palette.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={palette.danger} />
                    </Pressable>
                  </View>

                  <EstadoOcorrenciaBadge estado={oc.estado_ocorrencia} />
                </View>
              );
            })
          )}
          <Pagination
            page={paginaOcorrencias.pagina}
            total={paginaOcorrencias.total}
            onChange={paginaOcorrencias.setPagina}
          />
        </View>
      ) : null}

      {!aCarregar && section === 'reservas' ? (
        <View style={styles.sectionBody}>
          {paginaReservas.itens.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhuma reserva encontrada de momento.
            </Text>
          ) : (
            paginaReservas.itens.map((r) => (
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
          <Pagination
            page={paginaReservas.pagina}
            total={paginaReservas.total}
            onChange={paginaReservas.setPagina}
          />
        </View>
      ) : null}

      {!aCarregar && section === 'artistas' ? (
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
              onSelect={(valor) => {
                setArtistCategoryFilter(valor);
                paginaArtistas.setPagina(1);
              }}
            />
            <SelectModal
              label="Estado da licença"
              options={LICENCA_OPTIONS}
              selectedValue={licencaFilter}
              onSelect={(valor) => {
                setLicencaFilter(valor);
                paginaArtistas.setPagina(1);
              }}
            />
            <SelectModal
              label="Ordenação"
              options={[
                { label: 'Mais Seguidores', value: 'followersDesc' as const },
                { label: 'Menos Seguidores', value: 'followersAsc' as const },
                { label: 'Nome (A-Z)', value: 'nameAsc' as const },
              ]}
              selectedValue={artistSortBy}
              onSelect={(valor) => {
                setArtistSortBy(valor);
                paginaArtistas.setPagina(1);
              }}
            />
          </View>

          <Alerta texto={licencaFeedback} tipo="sucesso" />
          <Alerta texto={decisao ? '' : licencaError} />

          {paginaArtistas.itens.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhum artista registado.
            </Text>
          ) : (
            paginaArtistas.itens.map((artist) => {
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
          <Pagination
            page={paginaArtistas.pagina}
            total={paginaArtistas.total}
            onChange={paginaArtistas.setPagina}
          />
        </View>
      ) : null}

      {!aCarregar && section === 'utilizadores' ? (
        <View style={styles.sectionBody}>
          <View
            style={[
              styles.filterCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <FormField
              label="Pesquisar"
              placeholder="Nome ou email"
              value={userSearch}
              onChangeText={(texto) => {
                setUserSearch(texto);
                paginaUtilizadores.setPagina(1);
              }}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <SelectModal
              label="Cargo"
              options={[
                { label: 'Todos os Cargos', value: '' as const },
                { label: 'Admin', value: 'admin' as const },
                { label: 'Artista', value: 'artista' as const },
                { label: 'Utilizador', value: 'utilizador' as const },
              ]}
              selectedValue={userRoleFilter}
              onSelect={(valor) => {
                setUserRoleFilter(valor);
                paginaUtilizadores.setPagina(1);
              }}
            />
            <SelectModal
              label="Ordenação"
              options={[
                { label: 'Mais Recentes', value: 'dateDesc' as const },
                { label: 'Mais Antigos', value: 'dateAsc' as const },
                { label: 'Nome (A-Z)', value: 'nameAsc' as const },
              ]}
              selectedValue={userSortBy}
              onSelect={(valor) => {
                setUserSortBy(valor);
                paginaUtilizadores.setPagina(1);
              }}
            />
          </View>

          {paginaUtilizadores.itens.length === 0 ? (
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              Nenhum utilizador registado.
            </Text>
          ) : (
            paginaUtilizadores.itens.map((u) => (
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
                  {u.id_utilizador !== user?.id_utilizador ? (
                    <Pressable
                      onPress={() => handleDeleteUser(u)}
                      accessibilityLabel={`Remover utilizador ${u.nome_utilizador}`}
                      style={[styles.iconBtn, { backgroundColor: palette.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={palette.danger} />
                    </Pressable>
                  ) : null}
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
          <Pagination
            page={paginaUtilizadores.pagina}
            total={paginaUtilizadores.total}
            onChange={paginaUtilizadores.setPagina}
          />
        </View>
      ) : null}

      {section === 'spots' ? (
        <GerirSpots key={refreshCount} categorias={categories.filter((c) => c.ativa)} />
      ) : null}

      {!aCarregar && section === 'categorias' ? (
        <GerirCategorias categorias={categories} onUpdated={recarregar} />
      ) : null}

      {!aCarregar && section === 'resumo' ? (
        <AdminResumo reservas={dados.reservas} ocorrencias={ocorrencias} artistas={artists} />
      ) : null}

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
