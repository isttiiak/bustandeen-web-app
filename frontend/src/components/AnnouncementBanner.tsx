import { useState } from 'react';
import { AnnouncementBar, AnnouncementDetails } from './AnnouncementParts.js';
import { useActiveAnnouncement } from '../hooks/useAnnouncement.js';
import { useEscapeKey } from '../hooks/useEscapeKey.js';

const STATE_KEY = 'bustandeen_announcement_state';
/** Crossing the banner this many times hides it for HIDE_MS, then it returns. */
const MAX_DISMISSALS = 3;
const HIDE_MS = 24 * 60 * 60 * 1000;

interface BannerState {
  id: string;
  /** Times the banner was crossed since it last (re)appeared for a full cycle. */
  count: number;
  /** Epoch ms until which it stays hidden after the third crossing. */
  hiddenUntil: number;
  /** "Close permanently" was chosen for this announcement. */
  permanent: boolean;
}

/** Per-viewer convenience only, never shared state and never read by the
 * server. Same pattern as other per-viewer localStorage use in this app. */
function readState(id: string): BannerState {
  const fresh: BannerState = { id, count: 0, hiddenUntil: 0, permanent: false };
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<BannerState>;
    // A different announcement starts from scratch.
    if (parsed.id !== id) return fresh;
    return {
      id,
      count: Number(parsed.count) || 0,
      hiddenUntil: Number(parsed.hiddenUntil) || 0,
      permanent: parsed.permanent === true,
    };
  } catch {
    return fresh;
  }
}

function writeState(state: BannerState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore: private mode / blocked storage, it just won't persist
  }
}

/**
 * The public broadcast. Crossing it hides it only until the next reload; after
 * the third crossing it rests for 24 hours and then comes back, so an
 * announcement can't be lost by a single accidental tap. "Close permanently"
 * (inside the details dialog) is the only way to remove it for good.
 */
export default function AnnouncementBanner() {
  const { data: announcement } = useActiveAnnouncement();
  // Crossed during this page load: hidden until the next reload.
  const [crossed, setCrossed] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  useEscapeKey(() => setDetailsOpen(false), detailsOpen);

  if (!announcement || crossed) return null;

  const state = readState(announcement.id);
  if (state.permanent) return null;
  if (state.hiddenUntil > Date.now()) return null;

  const cross = () => {
    const wasResting = state.hiddenUntil > 0; // the 24h rest just ended
    const count = (wasResting ? 0 : state.count) + 1;
    writeState(
      count >= MAX_DISMISSALS
        ? { ...state, count: 0, hiddenUntil: Date.now() + HIDE_MS }
        : { ...state, count, hiddenUntil: 0 }
    );
    setCrossed(true);
  };

  const closeForever = () => {
    writeState({ ...state, permanent: true });
    setDetailsOpen(false);
    setCrossed(true);
  };

  const { title, body } = announcement;
  return (
    <>
      <div className="sticky top-0 z-[45]">
        <AnnouncementBar
          title={title}
          body={body}
          onDetails={() => setDetailsOpen(true)}
          onDismiss={cross}
        />
      </div>
      {detailsOpen && (
        <AnnouncementDetails
          title={title}
          body={body}
          onCancel={() => setDetailsOpen(false)}
          onCloseForever={closeForever}
        />
      )}
    </>
  );
}
