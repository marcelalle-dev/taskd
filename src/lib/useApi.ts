"use client";
// ============================================================
// useApi.ts : charge des données au premier affichage d'un composant.
// Utilisation :
//   const load = useCallback(() => api.listOffers(), []);
//   const { data, error, reload } = useApi(load);
//  - data  : undefined tant que ça charge, puis le résultat
//  - error : message en français si le chargement a échoué
//
// La fonction `load` doit être enveloppée dans useCallback : sinon elle
// serait "nouvelle" à chaque affichage et on rechargerait sans fin.
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "./api";

export function useApi<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // +1 = recharger

  useEffect(() => {
    let cancelled = false; // si le composant disparaît avant la réponse, on ignore celle-ci
    load()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data, error, reload };
}
