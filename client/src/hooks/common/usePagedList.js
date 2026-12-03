import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../utils/errorMessage.js';

// Liste paginée avec « Voir plus » : { items, total, loading, loadingMore, error, hasMore, loadMore, reload }.
// `load(page)` renvoie { items, total } (format de l'API) ; `key` change quand la recherche change : on repart de la page 1.
// `reload` relit les pages déjà affichées sans vider l'écran. Les réponses arrivées après un changement ou le démontage sont ignorées.
export function usePagedList(load, key) {
  const [state, setState] = useState({ items: [], total: 0, error: null, done: false });
  const [loadingMore, setLoadingMore] = useState(false);
  const [version, setVersion] = useState(0);
  const pages = useRef(1);
  const lastKey = useRef(key);
  const current = useRef({ load, key });
  current.current = { load, key };

  useEffect(() => {
    let ignore = false;
    if (lastKey.current !== key) {
      pages.current = 1;
      lastKey.current = key;
    }
    const wanted = Array.from({ length: pages.current }, (_, index) => index + 1);
    Promise.all(wanted.map((page) => current.current.load(page)))
      .then((results) => {
        if (ignore) return;
        setState({
          items: results.flatMap((result) => result.items),
          total: results[results.length - 1].total,
          error: null,
          done: true,
        });
      })
      .catch((error) => {
        if (!ignore) setState((old) => ({ ...old, error: getErrorMessage(error), done: true }));
      });
    return () => {
      ignore = true;
    };
  }, [key, version]);

  const loadMore = useCallback(async () => {
    const askedKey = current.current.key;
    setLoadingMore(true);
    try {
      const result = await current.current.load(pages.current + 1);
      if (current.current.key !== askedKey) return;
      pages.current += 1;
      setState((old) => ({
        ...old,
        items: [...old.items, ...result.items],
        total: result.total,
        error: null,
      }));
    } catch (error) {
      setState((old) => ({ ...old, error: getErrorMessage(error) }));
    } finally {
      setLoadingMore(false);
    }
  }, []);

  return {
    items: state.items,
    total: state.total,
    error: state.error,
    loading: !state.done,
    loadingMore,
    hasMore: state.items.length < state.total,
    loadMore,
    reload: useCallback(() => setVersion((v) => v + 1), []),
  };
}
