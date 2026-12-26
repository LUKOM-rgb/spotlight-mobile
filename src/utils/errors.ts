const ERROS_AUTH: Record<string, string> = {
  invalid_credentials: 'Email ou password incorretos.',
  email_not_confirmed: 'Confirma primeiro o teu email, no link que te enviámos.',
  user_already_exists: 'Este email já está registado.',
  email_exists: 'Este email já está registado.',
  email_address_invalid: 'O email não é válido.',
  validation_failed: 'O email não é válido.',
  weak_password: 'A password é demasiado fraca. Usa pelo menos 6 caracteres.',
  same_password: 'A nova password tem de ser diferente da atual.',
  reauthentication_needed: 'Por segurança, sai da conta, volta a entrar e tenta de novo.',
  signup_disabled: 'O registo de novas contas está desativado.',
  over_email_send_rate_limit: 'Foram enviados demasiados emails. Tenta mais tarde.',
  over_request_rate_limit: 'Demasiadas tentativas. Tenta mais tarde.',
};

// Índices UNIQUE e restrições CHECK do esquema que o utilizador pode violar.
const ERROS_RESTRICAO: Record<string, string> = {
  utilizador_nome_utilizador_check: 'O nome de utilizador é obrigatório.',
  utilizador_numero_telemovel_check: 'O número de telemóvel tem de ter exatamente 9 dígitos.',
  utilizador_numero_telemovel_key: 'Este número de telemóvel já está associado a outra conta.',
  categoria_nome: 'Já existe uma categoria com este nome.',
  utilizador_nome: 'Este nome de utilizador já está em uso.',
  seguidor_pkey: 'Já segues este artista.',
  spot_coordenadas: 'Já existe um spot ativo com esta latitude e longitude.',
  spot_horario: 'A abertura tem de ser antes do fecho.',
  spot_meias_horas: 'As horas têm de ser certas ou à meia hora.',
  spot_latitude_check: 'A latitude tem de estar entre -90 e 90.',
  spot_longitude_check: 'A longitude tem de estar entre -180 e 180.',
  duracao: 'A duração tem de ser múltipla de 30, entre 30 e 480 minutos.',
  ruido_max_db_check: 'O ruído máximo tem de estar entre 30 e 120 dB.',
  antecedencia_reserva_horas_check: 'A antecedência tem de estar entre 0 e 720 horas.',
  regra_global_check: 'A duração mínima não pode ser maior do que a máxima.',
};

export function mensagemDeErro(
  error: unknown,
  porOmissao = 'Não foi possível concluir a operação.',
): string {
  const { code = '', message = '' } = (error ?? {}) as { code?: string; message?: string };

  if (/network request failed|failed to fetch|fetch failed/i.test(message)) {
    return 'Erro de rede: não foi possível ligar ao servidor.';
  }
  if (ERROS_AUTH[code]) return ERROS_AUTH[code];
  // O registo falha assim quando o perfil viola um índice UNIQUE ou o formato do telemóvel.
  if (message.includes('Database error saving new user')) {
    return 'O nome de utilizador ou o telemóvel já está em uso.';
  }
  // Mensagens escritas por nós nas funções SQL.
  if (code === 'P0001') return message;
  if (code === '23505' || code === '23514') {
    const restricao = Object.keys(ERROS_RESTRICAO).find((nome) => message.includes(nome));
    return restricao ? ERROS_RESTRICAO[restricao] : porOmissao;
  }
  if (code === '42501') return 'Não tens permissão para fazer esta operação.';
  if (code === 'PGRST116') return 'O registo não existe ou não tens permissão para o alterar.';
  if (code === 'PGRST202' || code === 'PGRST205') {
    return 'A base de dados ainda não está preparada: falta executar o SQL no Supabase.';
  }
  // Erros criados na própria app.
  if (!code && error instanceof Error && error.name === 'Error') return message;
  return porOmissao;
}
