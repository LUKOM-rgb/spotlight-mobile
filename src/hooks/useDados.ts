import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { mensagemDeErro } from '../utils/errors';

// Carrega os dados sempre que o ecrã fica visível. "obter" tem de vir de useCallback.
export function useDados<T>(obter: () => Promise<T>, inicial: T, mensagemErro?: string) {
  const [dados, setDados] = useState<T>(inicial);
  const [erro, setErro] = useState('');
  const [aCarregar, setACarregar] = useState(true);
  const [aAtualizar, setAAtualizar] = useState(false);
  const ultimoPedido = useRef(0);

  const recarregar = useCallback(async () => {
    const pedido = ++ultimoPedido.current;
    // Uma resposta atrasada não pode substituir a de um pedido mais recente.
    const atual = () => pedido === ultimoPedido.current;
    try {
      const novos = await obter();
      if (atual()) {
        setDados(novos);
        setErro('');
      }
    } catch (err) {
      if (atual()) setErro(mensagemDeErro(err, mensagemErro));
    } finally {
      if (atual()) setACarregar(false);
    }
  }, [obter, mensagemErro]);

  useFocusEffect(
    useCallback(() => {
      void recarregar();
      return () => {
        ultimoPedido.current++;
      };
    }, [recarregar]),
  );

  const atualizar = useCallback(async () => {
    setAAtualizar(true);
    await recarregar();
    setAAtualizar(false);
  }, [recarregar]);

  return { dados, setDados, erro, aCarregar, aAtualizar, recarregar, atualizar };
}
