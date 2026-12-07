import { useEffect, useState } from 'react';
import type { DiseaseType, Estimate, InputData } from '../../shared/types';
import { api } from './api';

/** Asks the server for a new estimate shortly after the values stop changing. */
export function useEstimate(type: DiseaseType, values: InputData, complete: boolean) {
  const [state, setState] = useState<{ data: Estimate | null; error: string | null }>({ data: null, error: null });

  useEffect(() => {
    if (!complete) {
      setState({ data: null, error: null });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .estimate(type, values, controller.signal)
        .then((data) => setState({ data, error: null }))
        .catch((error: Error) => {
          if (!controller.signal.aborted) setState({ data: null, error: error.message });
        });
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [type, values, complete]);

  return state;
}
