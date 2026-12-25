import { useState } from 'react';
import { AnnouncementBar, AnnouncementDetails } from './AnnouncementParts.js';
import { useTranslation } from 'react-i18next';
import { useBanners } from '../hooks/useAnnouncement.js';
import { useEscapeKey } from '../hooks/useEscapeKey.js';
import { useUserProfile } from '../hooks/useUserProfile.js';
import { bannerFor, bannerText, readBannerState, writeBannerState } from '../utils/banners.js';
import { autoHijriCountry } from '../utils/hijriCountry.js';

/** Crossing the banner this many times hides it for HIDE_MS, then it returns. */
const MAX_DISMISSALS = 3;
const HIDE_MS = 24 * 60 * 60 * 1000;

/**
 * The public broadcast. Crossing it hides it only until the next reload; after
 * the third crossing it rests for 24 hours and then comes back, so an
 * announcement can't be lost by a single accidental tap. "Close permanently"
 * (inside the details dialog) is the only way to remove it for good.
 */
export default function AnnouncementBanner() {
  const { i18n } = useTranslation();
  const { data: banners } = useBanners();
  const { data: profile } = useUserProfile();
  // Crossed during this page load: hidden until the next reload.
  const [crossed, setCrossed] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(false);
  useEscapeKey(() => setDetailsOpen(false), detailsOpen);

  const banner = banners?.length ? bannerFor(banners, autoHijriCountry(profile?.country)) : null;
  if (!banner || crossed === banner.id) return null;

  const state = readBannerState(banner.id);
  if (state.permanent) return null;
  if (state.hiddenUntil > Date.now()) return null;

  const cross = () => {
    const wasResting = state.hiddenUntil > 0; // the 24h rest just ended
    const count = (wasResting ? 0 : state.count) + 1;
    writeBannerState(
      count >= MAX_DISMISSALS
        ? { ...state, count: 0, hiddenUntil: Date.now() + HIDE_MS }
        : { ...state, count, hiddenUntil: 0 }
    );
    setCrossed(banner.id);
  };

  const closeForever = () => {
    writeBannerState({ ...state, permanent: true });
    setDetailsOpen(false);
    setCrossed(banner.id);
  };

  const shown = { ...bannerText(banner, i18n.language), link: banner.link };
  return (
    <>
      <div className="sticky top-0 z-[45]">
        <AnnouncementBar {...shown} onDetails={() => setDetailsOpen(true)} onDismiss={cross} />
      </div>
      {detailsOpen && (
        <AnnouncementDetails
          {...shown}
          onCancel={() => setDetailsOpen(false)}
          onCloseForever={closeForever}
        />
      )}
    </>
  );
}
