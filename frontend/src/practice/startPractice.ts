import { AxiosError, type AxiosAdapter } from 'axios';
import api from '../lib/api.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { ME } from './practiceData.js';
import type { PracticeArea } from './practiceMode.js';
import { createPracticeServer } from './practiceServer.js';

const refuse = () => Promise.reject(new Error('Practice mode makes no requests.'));

/**
 * Turns this tab into practice mode, before the first screen. The panel's own
 * code runs unchanged, but every request it makes is answered in this page,
 * and any other way out is closed.
 */
export function startPractice(area: PracticeArea): void {
  const answer = createPracticeServer(area);
  const adapter: AxiosAdapter = async (config) => {
    const [status, data] = answer({
      method: config.method ?? 'get',
      path: config.url ?? '',
      params: config.params,
      search: decodeURIComponent(String(config.headers.get('X-Admin-Search') ?? '')),
      body: typeof config.data === 'string' ? JSON.parse(config.data) : undefined,
    });
    const response = { status, data, statusText: '', headers: {}, config };
    if (status < 400) return response;
    throw new AxiosError(`Status ${status}`, String(status), config, null, response);
  };
  api.defaults.adapter = adapter;
  // They add a real sign-in to a request and end a real session.
  api.interceptors.request.clear();
  api.interceptors.response.clear();
  window.fetch = refuse;
  navigator.sendBeacon = () => false;
  useAdminStore.getState().setSession(ME, 'ansar', area, 'ok', 'Practice');
}
