import { Ocorrencia, Reserva } from '../types/models';
import { timeToMinutes } from './formatters';

export interface UtilizacaoSpot {
  id_spot: number;
  local: string;
  ativas: number;
  canceladas: number;
  minutos: number;
  ocorrencias: number;
}

export function utilizacaoPorSpot(
  reservas: Reserva[],
  ocorrencias: Ocorrencia[],
): UtilizacaoSpot[] {
  const spots = new Map<number, UtilizacaoSpot>();
  const obter = (id_spot: number, local: string) => {
    const existente = spots.get(id_spot);
    if (existente) return existente;
    const novo = { id_spot, local, ativas: 0, canceladas: 0, minutos: 0, ocorrencias: 0 };
    spots.set(id_spot, novo);
    return novo;
  };
  for (const r of reservas) {
    const spot = obter(r.id_spot, r.spot_local);
    if (r.estado === 'ativa') {
      spot.ativas++;
      spot.minutos += timeToMinutes(r.hora_fim) - timeToMinutes(r.hora_inicio);
    } else {
      spot.canceladas++;
    }
  }
  for (const o of ocorrencias) obter(o.id_spot, o.local_ocorrencia).ocorrencias++;
  return [...spots.values()].sort((a, b) => b.ativas - a.ativas || a.id_spot - b.id_spot);
}
