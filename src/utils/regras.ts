import { Artista, RegrasGlobais, RegrasSpot, Reserva, Spot } from '../types/models';
import { minutesToTime, timeToMinutes } from './formatters';

export const BLOCO_MIN = 30;

export type RegrasEfetivas = RegrasGlobais &
  Pick<RegrasSpot, 'observacoes' | 'categorias_permitidas'>;

export interface Bloco {
  inicio: number;
  ocupado: boolean;
  disponivel: boolean;
}

export interface Intervalo {
  inicio: number;
  fim: number;
}

// A duração de um spot só pode ser mais restritiva do que a regra geral.
export function combinarRegras(globais: RegrasGlobais, spot: RegrasSpot): RegrasEfetivas {
  return {
    ruido_max_db: spot.ruido_max_db ?? globais.ruido_max_db,
    duracao_min_min: globais.duracao_min_min,
    duracao_max_min: Math.min(spot.duracao_max_min ?? Infinity, globais.duracao_max_min),
    antecedencia_reserva_horas: globais.antecedencia_reserva_horas,
    observacoes: spot.observacoes,
    categorias_permitidas: spot.categorias_permitidas,
  };
}

export const horasAte = (data: string, hora: string, agora = new Date()) =>
  (new Date(`${data}T${hora.slice(0, 5)}:00`).getTime() - agora.getTime()) / 3_600_000;

export function blocosDoDia(
  spot: Spot,
  regras: RegrasEfetivas,
  data: string,
  reservas: Reserva[],
  agora = new Date(),
): Bloco[] {
  const ocupados = reservas.map((r) => ({
    inicio: timeToMinutes(r.hora_inicio),
    fim: timeToMinutes(r.hora_fim),
  }));
  const blocos: Bloco[] = [];
  const fecho = timeToMinutes(spot.fecho);
  for (let m = timeToMinutes(spot.abertura); m + BLOCO_MIN <= fecho; m += BLOCO_MIN) {
    const ocupado = ocupados.some((r) => m < r.fim && m + BLOCO_MIN > r.inicio);
    const faltam = horasAte(data, minutesToTime(m), agora);
    blocos.push({
      inicio: m,
      ocupado,
      disponivel: !ocupado && faltam > 0 && faltam >= regras.antecedencia_reserva_horas,
    });
  }
  return blocos;
}

function livre(blocos: Bloco[], { inicio, fim }: Intervalo): boolean {
  const dentro = blocos.filter((b) => b.inicio >= inicio && b.inicio < fim);
  return dentro.length === (fim - inicio) / BLOCO_MIN && dentro.every((b) => b.disponivel);
}

// O primeiro toque marca o início; um toque mais à frente estende a reserva até esse bloco.
export function escolherBloco(
  blocos: Bloco[],
  regras: RegrasEfetivas,
  atual: Intervalo | null,
  tocado: number,
): Intervalo | null {
  if (atual?.inicio === tocado) return null;
  if (atual && tocado > atual.inicio) {
    const estendido = { inicio: atual.inicio, fim: tocado + BLOCO_MIN };
    const duracao = estendido.fim - estendido.inicio;
    if (
      duracao >= regras.duracao_min_min &&
      duracao <= regras.duracao_max_min &&
      livre(blocos, estendido)
    ) {
      return estendido;
    }
  }
  const minimo = { inicio: tocado, fim: tocado + regras.duracao_min_min };
  return livre(blocos, minimo) ? minimo : { inicio: tocado, fim: tocado + BLOCO_MIN };
}

// Porque é que o artista não pode reservar neste spot e dia. Vazio: pode.
export function impedimento(
  artista: Artista | null | undefined,
  regras: RegrasEfetivas,
  data: string,
): string {
  if (!artista) return 'Só artistas podem fazer reservas.';
  if (artista.estado_licenca === 'pendente') {
    return 'A tua licença ainda aguarda aprovação da Autarquia.';
  }
  if (artista.estado_licenca !== 'aprovada') return `A tua licença foi ${artista.estado_licenca}.`;
  if (artista.validade_licenca < data) return 'A tua licença não é válida na data da atuação.';
  const permitidas = regras.categorias_permitidas;
  if (permitidas.length > 0 && !permitidas.includes(artista.categoria_id)) {
    return 'O teu tipo de arte não é permitido neste spot.';
  }
  return '';
}
