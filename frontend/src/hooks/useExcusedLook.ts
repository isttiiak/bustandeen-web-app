import { MinusIcon } from '@heroicons/react/24/outline';
import { FlowerIcon } from '../components/icons/IslamicIcons.js';
import { useUiStore } from '../store/useUiStore.js';

const ROSE = {
  discreet: false,
  Icon: FlowerIcon,
  text: 'text-brand-pink',
  dot: 'bg-brand-pink',
  panel: 'bg-brand-pink/[0.06] border border-brand-pink/30',
  cell: 'bg-brand-pink/15 border border-brand-pink/40 text-brand-pink',
};

/** Discreet mode is for a shared phone: a plain dash, with nothing that names or colours a period. */
const PLAIN: Omit<typeof ROSE, 'Icon'> & { Icon: typeof MinusIcon } = {
  discreet: true,
  Icon: MinusIcon,
  text: 'text-white/60',
  dot: 'bg-white/30',
  panel: 'bg-white/[0.04] border border-white/15',
  cell: 'bg-white/[0.06] border border-white/20 text-white/60',
};

/** How an excused prayer or day is drawn, the same on every salat screen. */
export function useExcusedLook() {
  return useUiStore((s) => s.discreetMode) ? PLAIN : ROSE;
}
