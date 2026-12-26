// Todos os pedidos à base de dados. As permissões e as regras de negócio vivem no Supabase
// (ver supabase/migrations); aqui só se lê, escreve e propaga o erro.
import {
  Artista,
  ArtistaLista,
  Categoria,
  EstadoLicenca,
  Ocorrencia,
  OcorrenciaEstado,
  RegrasGlobais,
  RegrasSpot,
  Reserva,
  Spot,
  Utilizador,
} from '../types/models';
import { supabase } from './supabase';

function resultado<T>({ data, error }: { data: unknown; error: unknown }): T {
  if (error) throw error;
  return data as T;
}

// ---- Contas

export async function obterPerfil(authId: string): Promise<Utilizador> {
  const perfil = resultado<Utilizador | null>(
    // utilizador e artista também se ligam através de seguidor: é preciso dizer qual a relação.
    await supabase
      .from('utilizador')
      .select('*, artista!utilizador_id_artista_fkey(*)')
      .eq('auth_id', authId)
      .maybeSingle(),
  );
  if (!perfil) throw new Error('Esta conta não tem perfil no SpotLight.');
  return perfil;
}

export async function listarUtilizadores(): Promise<Utilizador[]> {
  return resultado(await supabase.from('utilizador').select('*'));
}

export async function atualizarPerfil(
  idUtilizador: number,
  dados: { nome_utilizador: string; numero_telemovel: string | null },
): Promise<void> {
  resultado(
    await supabase.from('utilizador').update(dados).eq('id_utilizador', idUtilizador).select().single(),
  );
}

export async function removerUtilizador(idUtilizador: number): Promise<void> {
  resultado(await supabase.rpc('remover_utilizador', { p_id_utilizador: idUtilizador }));
}

// ---- Artistas

export async function listarArtistas(): Promise<ArtistaLista[]> {
  return resultado(await supabase.rpc('listar_artistas'));
}

export async function pedirLicenca(dados: {
  numero_licenca: string;
  validade_licenca: string;
  categoria_id: number;
}): Promise<Artista> {
  return resultado(
    await supabase.rpc('pedir_licenca', {
      p_numero_licenca: dados.numero_licenca,
      p_validade_licenca: dados.validade_licenca,
      p_categoria_id: dados.categoria_id,
    }),
  );
}

export async function decidirLicenca(
  idArtista: number,
  estado: EstadoLicenca,
  motivo?: string,
): Promise<void> {
  resultado(
    await supabase.rpc('decidir_licenca', {
      p_id_artista: idArtista,
      p_estado: estado,
      p_motivo: motivo ?? null,
    }),
  );
}

export async function removerArtista(idArtista: number): Promise<void> {
  resultado(await supabase.rpc('remover_artista', { p_id_artista: idArtista }));
}

export async function seguir(idArtista: number): Promise<void> {
  resultado(await supabase.from('seguidor').insert({ id_artista: idArtista }));
}

export async function deixarDeSeguir(idArtista: number): Promise<void> {
  // A política da tabela limita a remoção às linhas do próprio utilizador.
  resultado(await supabase.from('seguidor').delete().eq('id_artista', idArtista));
}

// ---- Spots, categorias e regras

export async function listarCategorias({ inativas = false } = {}): Promise<Categoria[]> {
  const pedido = supabase.from('categoria').select('*').order('categoria_id');
  return resultado(await (inativas ? pedido : pedido.eq('ativa', true)));
}

export async function criarCategoria(nome: string): Promise<void> {
  resultado(await supabase.from('categoria').insert({ nome_categoria: nome }));
}

export async function atualizarCategoria(
  idCategoria: number,
  dados: Partial<Pick<Categoria, 'nome_categoria' | 'ativa'>>,
): Promise<void> {
  resultado(
    await supabase
      .from('categoria')
      .update(dados)
      .eq('categoria_id', idCategoria)
      .select()
      .single(),
  );
}

export async function listarSpots({ inativos = false } = {}): Promise<Spot[]> {
  const pedido = supabase.from('spot').select('*').order('id_spot');
  return resultado(await (inativos ? pedido : pedido.eq('ativo', true)));
}

export async function obterSpot(idSpot: number): Promise<Spot> {
  return resultado(await supabase.from('spot').select('*').eq('id_spot', idSpot).single());
}

type DadosSpot = Pick<Spot, 'localizacao' | 'latitude' | 'longitude' | 'abertura' | 'fecho'>;

export async function criarSpot(dados: DadosSpot): Promise<Spot> {
  return resultado(await supabase.from('spot').insert(dados).select().single());
}

export async function atualizarSpot(
  idSpot: number,
  dados: Partial<DadosSpot & Pick<Spot, 'ativo'>>,
): Promise<void> {
  resultado(await supabase.from('spot').update(dados).eq('id_spot', idSpot).select().single());
}

export async function obterRegrasGlobais(): Promise<RegrasGlobais> {
  return resultado(
    await supabase
      .from('regra_global')
      .select('ruido_max_db, duracao_min_min, duracao_max_min, antecedencia_reserva_horas')
      .single(),
  );
}

export async function atualizarRegrasGlobais(dados: RegrasGlobais): Promise<void> {
  resultado(await supabase.from('regra_global').update(dados).eq('id', 1).select().single());
}

export async function obterRegrasSpot(idSpot: number): Promise<RegrasSpot> {
  const [regras, categorias] = await Promise.all([
    supabase
      .from('regra_spot')
      .select('ruido_max_db, duracao_max_min, observacoes')
      .eq('id_spot', idSpot)
      .maybeSingle(),
    supabase.from('spot_categoria').select('categoria_id').eq('id_spot', idSpot),
  ]);
  return {
    ruido_max_db: null,
    duracao_max_min: null,
    observacoes: null,
    ...resultado<Omit<RegrasSpot, 'categorias_permitidas'> | null>(regras),
    categorias_permitidas: resultado<{ categoria_id: number }[]>(categorias).map(
      (c) => c.categoria_id,
    ),
  };
}

export async function guardarRegrasSpot(idSpot: number, regras: RegrasSpot): Promise<void> {
  const { categorias_permitidas: novas, ...campos } = regras;
  const { categorias_permitidas: atuais } = await obterRegrasSpot(idSpot);
  resultado(await supabase.from('regra_spot').upsert({ id_spot: idSpot, ...campos }));

  // Acrescenta antes de retirar: sem nenhuma linha, o spot aceitaria todas as artes.
  const acrescentar = novas.filter((id) => !atuais.includes(id));
  const retirar = atuais.filter((id) => !novas.includes(id));
  if (acrescentar.length > 0) {
    resultado(
      await supabase
        .from('spot_categoria')
        .insert(acrescentar.map((categoria_id) => ({ id_spot: idSpot, categoria_id }))),
    );
  }
  if (retirar.length > 0) {
    resultado(
      await supabase
        .from('spot_categoria')
        .delete()
        .eq('id_spot', idSpot)
        .in('categoria_id', retirar),
    );
  }
}

// ---- Reservas

export async function listarReservas(
  filtro: { id_artista?: number; id_spot?: number; data_evento?: string } = {},
  { canceladas = false } = {},
): Promise<Reserva[]> {
  return resultado(
    await supabase
      .from('reserva')
      .select('*')
      .match(canceladas ? filtro : { estado: 'ativa', ...filtro })
      .order('data_evento')
      .order('hora_inicio'),
  );
}

export async function criarReserva(dados: {
  id_spot: number;
  data_evento: string;
  hora_inicio: string;
  hora_fim: string;
}): Promise<void> {
  resultado(
    await supabase.rpc('criar_reserva', {
      p_id_spot: dados.id_spot,
      p_data_evento: dados.data_evento,
      p_hora_inicio: dados.hora_inicio,
      p_hora_fim: dados.hora_fim,
    }),
  );
}

export async function reagendarReserva(
  idReserva: number,
  dados: { data_evento: string; hora_inicio: string; hora_fim: string },
): Promise<void> {
  resultado(
    await supabase.rpc('reagendar_reserva', {
      p_id_reserva: idReserva,
      p_data_evento: dados.data_evento,
      p_hora_inicio: dados.hora_inicio,
      p_hora_fim: dados.hora_fim,
    }),
  );
}

export async function cancelarReserva(idReserva: number, motivo?: string): Promise<void> {
  resultado(
    await supabase.rpc('cancelar_reserva', { p_id_reserva: idReserva, p_motivo: motivo || null }),
  );
}

// ---- Ocorrências

export async function listarOcorrencias(
  filtro: { id_utilizador?: number } = {},
): Promise<Ocorrencia[]> {
  return resultado(
    await supabase
      .from('ocorrencia')
      .select('*')
      .match(filtro)
      .order('id_ocorrencia', { ascending: false }),
  );
}

export async function removerOcorrencia(idOcorrencia: number): Promise<void> {
  resultado(await supabase.from('ocorrencia').delete().eq('id_ocorrencia', idOcorrencia));
}

// O autor e o local são preenchidos pela base de dados.
export async function registarOcorrencia(
  dados: Pick<
    Ocorrencia,
    'id_spot' | 'data_ocorrencia' | 'hora_ocorrencia' | 'descricao_ocorrencia'
  >,
): Promise<void> {
  resultado(await supabase.from('ocorrencia').insert(dados));
}

export async function atualizarEstadoOcorrencia(
  idOcorrencia: number,
  estado: OcorrenciaEstado,
): Promise<void> {
  resultado(
    await supabase
      .from('ocorrencia')
      .update({ estado_ocorrencia: estado })
      .eq('id_ocorrencia', idOcorrencia)
      .select()
      .single(),
  );
}
