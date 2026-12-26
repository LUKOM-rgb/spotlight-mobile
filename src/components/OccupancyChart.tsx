import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import {
  criarReserva,
  listarCategorias,
  listarReservas,
  obterRegrasGlobais,
  obterRegrasSpot,
  obterSpot,
} from '../api/spotlight';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useDados } from '../hooks/useDados';
import { Categoria, Reserva, Spot } from '../types/models';
import { mensagemDeErro } from '../utils/errors';
import { formatIsoDate, hoursToLabel, minutesToTime, timeToHours } from '../utils/formatters';
import {
  blocosDoDia,
  combinarRegras,
  escolherBloco,
  impedimento,
  Intervalo,
  RegrasEfetivas,
} from '../utils/regras';
import { Alerta } from './Alerta';
import { BotaoAcao } from './BotaoAcao';
import { DateTimeField } from './DateTimeField';
import { HorarioPicker } from './HorarioPicker';

interface OccupancyChartProps {
  spotId: number;
  onReservationCreated?: () => void;
}

interface DadosDoDia {
  chave: string;
  spot: Spot;
  regras: RegrasEfetivas;
  categorias: Categoria[];
  reservas: Reserva[];
}

// A chave liga a mensagem ao spot e ao dia: ao mudar de um deles, deixa de aparecer.
interface Mensagem {
  chave: string;
  tipo: 'erro' | 'sucesso';
  texto: string;
}

function amanha(): string {
  const data = new Date();
  data.setDate(data.getDate() + 1);
  return formatIsoDate(data);
}

export function OccupancyChart({ spotId, onReservationCreated }: OccupancyChartProps) {
  const { palette } = useTheme();
  const { user } = useAuth();
  const podeReservar = user?.tipo === 'artista';
  const [date, setDate] = useState(() => (podeReservar ? amanha() : formatIsoDate(new Date())));
  const [escolha, setEscolha] = useState<(Intervalo & { chave: string }) | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  const chave = `${spotId}|${date}`;

  const obter = useCallback(async (): Promise<DadosDoDia> => {
    const [spot, globais, doSpot, categorias, reservas] = await Promise.all([
      obterSpot(spotId),
      obterRegrasGlobais(),
      obterRegrasSpot(spotId),
      listarCategorias({ inativas: true }),
      listarReservas({ id_spot: spotId, data_evento: date }),
    ]);
    return {
      chave: `${spotId}|${date}`,
      spot,
      regras: combinarRegras(globais, doSpot),
      categorias,
      reservas,
    };
  }, [spotId, date]);

  const { dados, erro, recarregar } = useDados<DadosDoDia | null>(
    obter,
    null,
    'Não foi possível carregar a ocupação do spot.',
  );

  const mostrar = (tipo: Mensagem['tipo'], texto: string) => setMensagem({ chave, tipo, texto });

  const cartao = { backgroundColor: palette.card, borderColor: palette.border };
  const cabecalho = (
    <>
      <Text style={[styles.heading, { color: palette.tealText }]}>
        {podeReservar ? 'RESERVAR SPOT' : 'OCUPAÇÃO DO SPOT'} #{spotId}
      </Text>
      <DateTimeField label="Data do Evento" mode="date" value={date} onChange={setDate} />
      <Alerta texto={erro} />
    </>
  );

  // Os dados do spot ou do dia anterior não servem para o que está escolhido agora.
  if (!dados || dados.chave !== chave) {
    return (
      <View style={[styles.card, cartao]}>
        {cabecalho}
        {erro ? null : <ActivityIndicator color={palette.primary} style={{ margin: 12 }} />}
      </View>
    );
  }

  const { spot, regras, categorias, reservas } = dados;
  const minHour = Math.max(0, Math.floor(timeToHours(spot.abertura)) - 1);
  const maxHour = Math.min(24, Math.ceil(timeToHours(spot.fecho)) + 1);
  const totalSpan = Math.max(1, maxHour - minHour);

  const blocos = blocosDoDia(spot, regras, date, reservas);
  const selecao = escolha?.chave === chave ? escolha : null;
  const duracao = selecao ? selecao.fim - selecao.inicio : 0;
  const bloqueio = podeReservar ? impedimento(user.artista, regras, date) : '';

  const permitidas = categorias
    .filter((c) => regras.categorias_permitidas.includes(c.categoria_id))
    .map((c) => c.nome_categoria);
  const linhasRegras = [
    `Horário: ${spot.abertura.slice(0, 5)} - ${spot.fecho.slice(0, 5)}`,
    `Duração: ${regras.duracao_min_min} a ${regras.duracao_max_min} minutos`,
    `Antecedência mínima: ${regras.antecedencia_reserva_horas} horas`,
    `Ruído máximo: ${regras.ruido_max_db} dB`,
    `Artes permitidas: ${permitidas.length > 0 ? permitidas.join(', ') : 'todas'}`,
    ...(regras.observacoes ? [`Observações: ${regras.observacoes}`] : []),
  ];

  const tocarBloco = (inicio: number) => {
    setMensagem(null);
    const nova = escolherBloco(blocos, regras, selecao, inicio);
    setEscolha(nova && { ...nova, chave });
  };

  const handleSubmit = async () => {
    setMensagem(null);
    if (!selecao) {
      mostrar('erro', 'Escolhe a hora da reserva.');
      return;
    }
    if (duracao < regras.duracao_min_min || duracao > regras.duracao_max_min) {
      mostrar(
        'erro',
        `A reserva deve ter entre ${regras.duracao_min_min} e ${regras.duracao_max_min} minutos.`,
      );
      return;
    }
    setSubmitting(true);
    try {
      await criarReserva({
        id_spot: spotId,
        data_evento: date,
        hora_inicio: minutesToTime(selecao.inicio),
        hora_fim: minutesToTime(selecao.fim),
      });
      mostrar('sucesso', 'Reserva criada com sucesso!');
      setEscolha(null);
      onReservationCreated?.();
    } catch (err) {
      mostrar('erro', mensagemDeErro(err, 'Erro ao criar reserva.'));
    } finally {
      setSubmitting(false);
    }
    // Também depois de um erro: outra pessoa pode ter ocupado a hora entretanto.
    await recarregar();
  };

  return (
    <View style={[styles.card, cartao]}>
      {cabecalho}

      <View style={[styles.regras, { backgroundColor: palette.surfaceMuted }]}>
        <Text style={[styles.regrasTitulo, { color: palette.text }]}>Regras deste spot</Text>
        {linhasRegras.map((linha) => (
          <Text key={linha} style={[styles.regra, { color: palette.textSecondary }]}>
            {linha}
          </Text>
        ))}
      </View>

      {podeReservar ? (
        <>
          <Alerta texto={bloqueio} />
          {bloqueio ? null : (
            <>
              <Text style={[styles.ajuda, { color: palette.textMuted }]}>
                Toca na hora de início e depois no último bloco que queres ocupar.
              </Text>
              <HorarioPicker blocos={blocos} selecao={selecao} onPress={tocarBloco} />
              {blocos.some((b) => b.disponivel) ? null : (
                <Text style={[styles.ajuda, { color: palette.textMuted }]}>
                  Não há horas livres neste dia. Experimenta outra data.
                </Text>
              )}
              {selecao ? (
                <Text style={[styles.selecao, { color: palette.tealText }]}>
                  {minutesToTime(selecao.inicio)} - {minutesToTime(selecao.fim)} ({duracao} min)
                </Text>
              ) : null}
            </>
          )}
          {mensagem?.chave === chave ? (
            <Alerta texto={mensagem.texto} tipo={mensagem.tipo} />
          ) : null}
          {bloqueio ? null : (
            <View style={styles.confirmar}>
              <BotaoAcao
                label="Confirmar Reserva"
                onPress={() => void handleSubmit()}
                aGuardar={submitting}
                disabled={!selecao}
              />
            </View>
          )}
        </>
      ) : null}

      <View style={styles.chartSection}>
        <Text style={[styles.chartLabel, { color: palette.textMuted }]}>
          OCUPAÇÃO DO DIA SELECIONADO
        </Text>

        <>
            <View
              style={[
                styles.timelineTrack,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}
            >
              {reservas.map((res) => {
                const startH = timeToHours(res.hora_inicio);
                const endH = timeToHours(res.hora_fim);
                const clampedStart = Math.max(minHour, Math.min(maxHour, startH));
                const clampedEnd = Math.max(clampedStart, Math.min(maxHour, endH));
                const leftPct = ((clampedStart - minHour) / totalSpan) * 100;
                const widthPct = Math.max(2, ((clampedEnd - clampedStart) / totalSpan) * 100);
                return (
                  <View
                    key={res.id_reserva}
                    style={[
                      styles.timelineBlock,
                      {
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        backgroundColor: palette.primary,
                      },
                    ]}
                  />
                );
              })}
            </View>

            <View style={styles.axisRow}>
              <Text style={[styles.axisText, { color: palette.textMuted }]}>
                {hoursToLabel(minHour)}
              </Text>
              <Text style={[styles.axisText, { color: palette.textMuted }]}>
                {hoursToLabel((minHour + maxHour) / 2)}
              </Text>
              <Text style={[styles.axisText, { color: palette.textMuted }]}>
                {hoursToLabel(maxHour)}
              </Text>
            </View>

            {reservas.length === 0 ? (
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                Sem reservas para este dia.
              </Text>
            ) : (
              <View style={styles.slotsWrap}>
                {reservas.map((r) => (
                  <View
                    key={r.id_reserva}
                    style={[styles.slotChip, { backgroundColor: palette.accentSoft }]}
                  >
                    <Text style={{ color: palette.tealText, fontSize: 12, fontWeight: '600' }}>
                      {r.hora_inicio.slice(0, 5)} — {r.hora_fim.slice(0, 5)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
        </>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  heading: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  regras: { borderRadius: 10, padding: 12, marginBottom: 14, gap: 3 },
  regrasTitulo: { fontSize: 13, fontWeight: '700', marginBottom: 3 },
  regra: { fontSize: 12, lineHeight: 17 },
  ajuda: { fontSize: 12, marginBottom: 8 },
  selecao: { fontSize: 15, fontWeight: '700', marginBottom: 12 },
  confirmar: { marginBottom: 18 },
  chartSection: {
    gap: 8,
  },
  chartLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  timelineTrack: {
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  timelineBlock: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    borderRadius: 5,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  axisText: {
    fontSize: 11,
  },
  emptyText: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  slotsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  slotChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
});
