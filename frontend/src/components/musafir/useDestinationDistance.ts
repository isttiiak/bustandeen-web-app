import { useEffect, useState } from 'react';
import { readSavedPlace } from '@bustandeen/core';
import { suggestPlaces } from '../../utils/geocode.js';
import { distanceKm, homePlace } from '../../utils/musafir.js';

/**
 * How far a typed destination is from home, in a straight line. Only for a name that is in the
 * city list on the device ("Sylhet", "সিলেট"); nothing typed here is sent anywhere. From the
 * place the journey began when it is already on, else from the prayer times location.
 */
export function useDestinationDistance(
  destination: string,
  travelling: boolean
): { km: number; name: string } | null {
  const [found, setFound] = useState<{ km: number; name: string; query: string } | null>(null);
  const query = destination.trim();
  useEffect(() => {
    const home = (travelling ? homePlace() : null) ?? readSavedPlace();
    if (!home || query.length < 3) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      suggestPlaces(query)
        .then((places) => {
          const place = places.find((p) => p.match === 'exact');
          if (cancelled || !place) return;
          setFound({ km: Math.round(distanceKm(home, place)), name: place.name, query });
        })
        .catch(() => {
          /* offline before the list was saved: no distance */
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, travelling]);
  return found && found.query === query ? found : null;
}
