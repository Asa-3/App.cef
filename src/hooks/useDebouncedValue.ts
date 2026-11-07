import { useEffect, useState } from 'react';

/** Devolve o valor só depois que ele para de mudar por `delay` ms (evita uma busca a cada tecla). */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
