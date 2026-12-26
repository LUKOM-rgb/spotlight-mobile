import { useState } from 'react';

export function usePaginacao<T>(itens: T[], porPagina: number) {
  const [pedida, setPagina] = useState(1);
  const total = Math.max(1, Math.ceil(itens.length / porPagina));
  // A lista pode encolher (filtro, remoção) e deixar a página pedida sem itens.
  const pagina = Math.min(pedida, total);
  return {
    itens: itens.slice((pagina - 1) * porPagina, pagina * porPagina),
    pagina,
    total,
    setPagina,
  };
}
