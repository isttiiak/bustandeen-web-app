import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

/** True when a page was opened to show its own settings (`/salat?settings=1`, from the main
 * Settings page). The address is tidied right away, so Back or a reload does not open the
 * settings a second time. */
export function useSettingsLink(): boolean {
  const [params, setParams] = useSearchParams();
  const [asked] = useState(() => params.get('settings') === '1');
  useEffect(() => {
    if (!params.has('settings')) return;
    const rest = new URLSearchParams(params);
    rest.delete('settings');
    setParams(rest, { replace: true });
  }, [params, setParams]);
  return asked;
}
