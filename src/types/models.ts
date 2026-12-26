export type UserRole = 'utilizador' | 'artista' | 'admin';
export type EstadoLicenca = 'pendente' | 'aprovada' | 'rejeitada' | 'revogada';

export interface Artista {
  id_artista: number;
  numero_licenca: string;
  validade_licenca: string;
  categoria_id: number;
  estado_licenca: EstadoLicenca;
  motivo_estado: string | null;
}

export interface Utilizador {
  id_utilizador: number;
  auth_id: string;
  email: string;
  tipo: UserRole;
  data_registo: string;
  nome_utilizador: string;
  numero_telemovel: string | null;
  id_artista: number | null;
  artista?: Artista | null;
}

// Linha de listar_artistas(). O número da licença só vem para o próprio e para administradores.
export interface ArtistaLista {
  id_utilizador: number;
  nome_utilizador: string;
  data_registo: string;
  id_artista: number;
  numero_licenca: string | null;
  validade_licenca: string;
  categoria_id: number;
  estado_licenca: EstadoLicenca;
  total_seguidores: number;
  a_seguir: boolean;
}

export interface Categoria {
  categoria_id: number;
  nome_categoria: string;
  ativa: boolean;
}

export interface Spot {
  id_spot: number;
  localizacao: string;
  longitude: number;
  latitude: number;
  abertura: string;
  fecho: string;
  ativo: boolean;
}

export interface RegrasGlobais {
  ruido_max_db: number;
  duracao_min_min: number;
  duracao_max_min: number;
  antecedencia_reserva_horas: number;
}

// Os campos a null seguem a regra geral; sem categorias, todas são permitidas.
export interface RegrasSpot {
  ruido_max_db: number | null;
  duracao_max_min: number | null;
  observacoes: string | null;
  categorias_permitidas: number[];
}

export interface Reserva {
  id_reserva: number;
  id_spot: number;
  id_artista: number;
  spot_local: string;
  data_emissao: string;
  data_evento: string;
  hora_inicio: string;
  hora_fim: string;
  estado: 'ativa' | 'cancelada';
  cancelada_por: number | null;
  motivo_cancelamento: string | null;
  // Preenchido na app, para a vista da Autarquia.
  nome_artista?: string;
}

export type OcorrenciaEstado = 'pendente' | 'em progresso' | 'resolvida';

export interface Ocorrencia {
  id_ocorrencia: number;
  data_ocorrencia: string;
  data_envio: string;
  hora_ocorrencia: string;
  local_ocorrencia: string;
  descricao_ocorrencia: string | null;
  estado_ocorrencia: OcorrenciaEstado;
  id_utilizador: number;
  id_spot: number;
}
