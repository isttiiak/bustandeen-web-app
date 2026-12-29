import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

/** True when a page was opened by a link that asks for something on it (`/salat?settings=1`).
 * The address is tidied right away, so Back or a reload does not open it a second time. */
function useAskedInLink(name: string): boolean {
  const [params, setParams] = useSearchParams();
  const [asked] = useState(() => params.get(name) === '1');
  useEffect(() => {
    if (!params.has(name)) return;
    const rest = new URLSearchParams(params);
    rest.delete(name);
    setParams(rest, { replace: true });
  }, [params, setParams, name]);
  return asked;
}

/** The page's own settings, from the main Settings page. */
export const useSettingsLink = (): boolean => useAskedInLink('settings');

/** Starting a journey on the prayer tracker, from Home and the Musafir page. */
export const useJourneyLink = (): boolean => useAskedInLink('journey');
