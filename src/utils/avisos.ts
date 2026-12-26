import { Artista, Reserva } from '../types/models';
import { formatDatePt, formatIsoDate, isPastReservation } from './formatters';

export interface Aviso {
  id: string;
  tipo: 'info' | 'atencao' | 'erro';
  texto: string;
}

const DIAS_ANTES_DE_EXPIRAR = 30;

function avisoDaLicenca(artista: Artista, agora: Date): Aviso | null {
  const { estado_licenca, motivo_estado, validade_licenca } = artista;
  if (estado_licenca === 'pendente') {
    return { id: 'licenca', tipo: 'info', texto: 'A tua licença aguarda aprovação da Autarquia.' };
  }
  if (estado_licenca !== 'aprovada') {
    const motivo = motivo_estado ? ` Motivo: ${motivo_estado}` : '';
    return { id: 'licenca', tipo: 'erro', texto: `A tua licença foi ${estado_licenca}.${motivo}` };
  }
  if (validade_licenca < formatIsoDate(agora)) {
    return {
      id: 'licenca',
      tipo: 'erro',
      texto: 'A tua licença expirou. Atualiza-a no Perfil para voltares a reservar.',
    };
  }
  const limite = new Date(agora);
  limite.setDate(limite.getDate() + DIAS_ANTES_DE_EXPIRAR);
  if (validade_licenca <= formatIsoDate(limite)) {
    return {
      id: 'licenca',
      tipo: 'atencao',
      texto: `A tua licença expira a ${formatDatePt(validade_licenca)}.`,
    };
  }
  return null;
}

const descrever = (r: Reserva) =>
  `${r.spot_local}, ${formatDatePt(r.data_evento)} às ${r.hora_inicio.slice(0, 5)}`;

export function criarAvisos(
  artista: Artista,
  idUtilizador: number,
  reservas: Reserva[],
  agora = new Date(),
): Aviso[] {
  const licenca = avisoDaLicenca(artista, agora);
  const futuras = reservas.filter((r) => !isPastReservation(r.data_evento, r.hora_fim, agora));
  const proxima = futuras.find((r) => r.estado === 'ativa');
  const canceladas = futuras.filter(
    (r) => r.estado === 'cancelada' && r.cancelada_por !== idUtilizador,
  );
  return [
    ...(licenca ? [licenca] : []),
    ...canceladas.map<Aviso>((r) => ({
      id: `cancelada-${r.id_reserva}`,
      tipo: 'erro',
      texto:
        `A Autarquia cancelou a tua reserva: ${descrever(r)}.` +
        (r.motivo_cancelamento ? ` Motivo: ${r.motivo_cancelamento}` : ''),
    })),
    ...(proxima
      ? [{ id: 'proxima', tipo: 'info' as const, texto: `Próxima atuação: ${descrever(proxima)}.` }]
      : []),
  ];
}
