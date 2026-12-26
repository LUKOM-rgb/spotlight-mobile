import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cancelarReserva, reagendarReserva } from '../api/spotlight';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Reserva } from '../types/models';
import { mensagemDeErro } from '../utils/errors';
import { formatDatePt, isPastReservation } from '../utils/formatters';
import { horasAte } from '../utils/regras';
import { DateTimeField } from './DateTimeField';
import { FormField } from './FormField';
import { FormModal } from './FormModal';
import { Segmentos } from './Segmentos';

type Vista = 'proximas' | 'passadas' | 'canceladas';

// Regra da base de dados: o artista só altera ou cancela até 24 horas antes.
const HORAS_LIMITE = 24;

interface ReservasListProps {
  reservations: Reserva[];
  canManage?: boolean;
  onUpdated?: () => void;
}

export function ReservasList({
  reservations,
  canManage = false,
  onUpdated,
}: ReservasListProps) {
  const { palette } = useTheme();
  const { user } = useAuth();
  const isAdmin = user?.tipo === 'admin';
  const [editTarget, setEditTarget] = useState<Reserva | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Reserva | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editError, setEditError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [motivo, setMotivo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [vista, setVista] = useState<Vista>('proximas');

  const grupos: Record<Vista, Reserva[]> = { proximas: [], passadas: [], canceladas: [] };
  for (const reserva of reservations) {
    if (reserva.estado === 'cancelada') grupos.canceladas.push(reserva);
    else if (isPastReservation(reserva.data_evento, reserva.hora_fim)) grupos.passadas.push(reserva);
    else grupos.proximas.push(reserva);
  }
  grupos.passadas.reverse();
  grupos.canceladas.reverse();
  const visiveis = grupos[vista];

  const openEdit = (reserva: Reserva) => {
    setEditError('');
    setEditTarget(reserva);
    setEditDate(reserva.data_evento);
    setEditStart(reserva.hora_inicio.slice(0, 5));
    setEditEnd(reserva.hora_fim.slice(0, 5));
  };

  const openDelete = (reserva: Reserva) => {
    setDeleteError('');
    setMotivo('');
    setDeleteTarget(reserva);
  };

  const confirmEdit = async () => {
    if (!editTarget) return;
    try {
      setSubmitting(true);
      setEditError('');
      await reagendarReserva(editTarget.id_reserva, {
        data_evento: editDate,
        hora_inicio: editStart,
        hora_fim: editEnd,
      });
      setEditTarget(null);
      onUpdated?.();
    } catch (err) {
      setEditError(mensagemDeErro(err, 'Erro ao atualizar reserva.'));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      setDeleteError('');
      await cancelarReserva(deleteTarget.id_reserva, motivo.trim());
      setDeleteTarget(null);
      onUpdated?.();
    } catch (err) {
      setDeleteError(mensagemDeErro(err, 'Erro ao cancelar a reserva.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View>
      <Segmentos
        opcoes={[
          { valor: 'proximas', label: 'Próximas', total: grupos.proximas.length },
          { valor: 'passadas', label: 'Passadas', total: grupos.passadas.length },
          ...(canManage
            ? [
                {
                  valor: 'canceladas' as const,
                  label: 'Canceladas',
                  total: grupos.canceladas.length,
                },
              ]
            : []),
        ]}
        valor={vista}
        onChange={setVista}
      />

      {visiveis.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Text style={{ color: palette.textMuted, fontStyle: 'italic', fontSize: 14 }}>
            Nenhuma reserva nesta lista.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {visiveis.map((item) => {
            const encerrada = vista !== 'proximas';
            const dentroDoPrazo =
              isAdmin || horasAte(item.data_evento, item.hora_inicio) >= HORAS_LIMITE;
            return (
              <View
                key={item.id_reserva}
                style={[
                  styles.card,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.spotTitle, { color: palette.text }]}>
                      Spot {item.id_spot}
                      {item.spot_local ? ` — ${item.spot_local}` : ''}
                    </Text>
                    <Text style={[styles.metaText, { color: palette.textSecondary }]}>
                      {formatDatePt(item.data_evento)} · {item.hora_inicio.slice(0, 5)} -{' '}
                      {item.hora_fim.slice(0, 5)}
                    </Text>
                    {isAdmin && item.nome_artista ? (
                      <Text style={[styles.metaText, { color: palette.textMuted }]}>
                        {item.nome_artista}
                      </Text>
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: encerrada ? palette.surfaceMuted : palette.successSoft },
                    ]}
                  >
                    <Text
                      style={{
                        color: encerrada ? palette.textMuted : palette.success,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {{ proximas: 'Agendada', passadas: 'Passada', canceladas: 'Cancelada' }[vista]}
                    </Text>
                  </View>
                </View>

                {vista === 'canceladas' && item.motivo_cancelamento ? (
                  <Text style={[styles.metaText, { color: palette.danger }]}>
                    Motivo: {item.motivo_cancelamento}
                  </Text>
                ) : null}

                {canManage && !encerrada && !dentroDoPrazo ? (
                  <Text style={[styles.metaText, { color: palette.textMuted }]}>
                    Faltam menos de {HORAS_LIMITE} horas: já não podes alterar nem cancelar.
                  </Text>
                ) : null}

                {canManage && !encerrada && dentroDoPrazo ? (
                  <View style={[styles.actionsRow, { borderTopColor: palette.border }]}>
                    {!isAdmin ? (
                      <Pressable
                        onPress={() => openEdit(item)}
                        style={[styles.actionBtn, { backgroundColor: palette.surfaceMuted }]}
                      >
                        <Ionicons name="pencil-outline" size={16} color={palette.primary} />
                        <Text style={{ color: palette.primary, fontWeight: '600', fontSize: 12 }}>
                          Editar
                        </Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => openDelete(item)}
                      style={[styles.actionBtn, { backgroundColor: palette.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={palette.danger} />
                      <Text style={{ color: palette.danger, fontWeight: '600', fontSize: 12 }}>
                        Cancelar reserva
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <FormModal
        visible={Boolean(editTarget)}
        title="EDITAR RESERVA"
        error={editError}
        submitting={submitting}
        confirmLabel="Guardar"
        onConfirm={confirmEdit}
        onClose={() => setEditTarget(null)}
      >
        <DateTimeField label="Data" mode="date" value={editDate} onChange={setEditDate} />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <DateTimeField
              label="Início"
              mode="time"
              halfHours
              value={editStart}
              onChange={setEditStart}
            />
          </View>
          <View style={{ flex: 1 }}>
            <DateTimeField
              label="Fim"
              mode="time"
              halfHours
              value={editEnd}
              onChange={setEditEnd}
            />
          </View>
        </View>
      </FormModal>

      <FormModal
        visible={Boolean(deleteTarget)}
        title="CANCELAR RESERVA"
        error={deleteError}
        submitting={submitting}
        confirmLabel="Cancelar reserva"
        cancelLabel="Voltar"
        danger
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      >
        <Text style={[styles.confirmBody, { color: palette.textSecondary }]}>
          Tens a certeza que queres cancelar a reserva do Spot {deleteTarget?.id_spot} em{' '}
          {formatDatePt(deleteTarget?.data_evento)}? Esta ação não pode ser desfeita.
        </Text>
        {isAdmin ? (
          <FormField
            label="Motivo (o artista vai poder vê-lo)"
            value={motivo}
            onChangeText={setMotivo}
            maxLength={255}
          />
        ) : null}
      </FormModal>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  spotTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 13,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  confirmBody: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
});
