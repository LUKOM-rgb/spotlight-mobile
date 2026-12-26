import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ArtistaLista, Ocorrencia, Reserva } from '../../types/models';
import { formatIsoDate } from '../../utils/formatters';
import { utilizacaoPorSpot } from '../../utils/resumo';
import { Segmentos } from '../Segmentos';

type Periodo = 'mes' | 'ano' | 'sempre';

interface AdminResumoProps {
  reservas: Reserva[];
  ocorrencias: Ocorrencia[];
  artistas: ArtistaLista[];
}

export function AdminResumo({ reservas, ocorrencias, artistas }: AdminResumoProps) {
  const { palette } = useTheme();
  const [periodo, setPeriodo] = useState<Periodo>('mes');

  const { spots, ocorrenciasNoPeriodo } = useMemo(() => {
    const prefixo = formatIsoDate(new Date()).slice(0, { mes: 7, ano: 4, sempre: 0 }[periodo]);
    const noPeriodo = ocorrencias.filter((o) => o.data_ocorrencia.startsWith(prefixo));
    return {
      ocorrenciasNoPeriodo: noPeriodo,
      spots: utilizacaoPorSpot(
        reservas.filter((r) => r.data_evento.startsWith(prefixo)),
        noPeriodo,
      ),
    };
  }, [reservas, ocorrencias, periodo]);

  const contar = (estado: Ocorrencia['estado_ocorrencia']) =>
    ocorrenciasNoPeriodo.filter((o) => o.estado_ocorrencia === estado).length;
  const somar = (campo: 'ativas' | 'canceladas') => spots.reduce((t, s) => t + s[campo], 0);

  const linhas = [
    ['Licenças por aprovar', artistas.filter((a) => a.estado_licenca === 'pendente').length],
    ['Reservas ativas', somar('ativas')],
    ['Reservas canceladas', somar('canceladas')],
    ['Ocorrências pendentes', contar('pendente')],
    ['Ocorrências em progresso', contar('em progresso')],
    ['Ocorrências resolvidas', contar('resolvida')],
  ] as const;

  const cartao = { backgroundColor: palette.card, borderColor: palette.border };

  return (
    <View>
      <Segmentos
        opcoes={[
          { valor: 'mes', label: 'Este mês' },
          { valor: 'ano', label: 'Este ano' },
          { valor: 'sempre', label: 'Desde sempre' },
        ]}
        valor={periodo}
        onChange={setPeriodo}
      />

      <View style={[styles.card, cartao]}>
        {linhas.map(([label, total]) => (
          <View key={label} style={styles.linha}>
            <Text style={{ color: palette.textSecondary, fontSize: 14 }}>{label}</Text>
            <Text style={{ color: palette.text, fontSize: 14, fontWeight: '700' }}>{total}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.titulo, { color: palette.text }]}>Utilização por spot</Text>
      {spots.length === 0 ? (
        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          Sem reservas nem ocorrências neste período.
        </Text>
      ) : (
        spots.map((spot) => (
          <View key={spot.id_spot} style={[styles.card, cartao]}>
            <Text style={[styles.local, { color: palette.text }]}>{spot.local}</Text>
            <Text style={{ color: palette.tealText, fontSize: 13 }}>
              {spot.ativas} {spot.ativas === 1 ? 'reserva' : 'reservas'} ·{' '}
              {(spot.minutos / 60).toLocaleString('pt-PT')} h reservadas
            </Text>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>
              {spot.canceladas} {spot.canceladas === 1 ? 'cancelada' : 'canceladas'} ·{' '}
              {spot.ocorrencias} {spot.ocorrencias === 1 ? 'ocorrência' : 'ocorrências'}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6, marginBottom: 10 },
  linha: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  titulo: { fontSize: 16, fontWeight: '700', marginTop: 8, marginBottom: 10 },
  local: { fontSize: 15, fontWeight: '700' },
});
