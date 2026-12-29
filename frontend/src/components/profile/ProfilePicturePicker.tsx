import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { CheckIcon } from '@heroicons/react/24/solid';
import { AVATARS, AVATAR_GROUPS, AvatarDisc } from '../icons/AvatarGlyphs.js';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import { DIALOG, ITEM } from '../bustanStyles.js';

interface Props {
  open: boolean;
  onClose: () => void;
  /** The photo of the connected Google account, when there is one. */
  googlePhotoUrl: string | null;
  googleEmail?: string;
  usesPhoto: boolean;
  selectedId: string | null;
  onAvatar: (id: string) => void;
  onGooglePhoto: () => void;
  saving: boolean;
}

/** One sheet for the picture: the Google photo, or a drawn avatar. A tap saves it.
 *  Portaled: the page sits in AnimatedBackground's `relative z-10`, under the navbar. */
export default function ProfilePicturePicker({
  open,
  onClose,
  googlePhotoUrl,
  googleEmail,
  usesPhoto,
  selectedId,
  onAvatar,
  onGooglePhoto,
  saving,
}: Props) {
  const { t } = useTranslation();
  useEscapeKey(onClose, open);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-picture-title"
            className={`${DIALOG} w-full max-w-xl max-h-[85dvh] flex flex-col overflow-hidden`}
          >
            <div className="flex items-center justify-between gap-3 pl-5 pr-3 py-3 border-b border-brand-border">
              <h2 id="profile-picture-title" className="font-display text-lg font-bold text-white">
                {t('profile.choosePicture')}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close', 'Close')}
                className="w-11 h-11 grid place-items-center rounded-control text-white/70 hover:text-white hover:bg-brand-surface transition-colors"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-4 sm:px-5 pt-4 pb-6 space-y-5">
              {googlePhotoUrl && (
                <button
                  type="button"
                  onClick={onGooglePhoto}
                  disabled={saving}
                  aria-pressed={usesPhoto}
                  className={`${ITEM} w-full flex items-center gap-3 text-white disabled:opacity-50`}
                >
                  <img
                    src={googlePhotoUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {t('profile.useGooglePhoto', 'Use Google Account Photo')}
                    </span>
                    <span className="block text-white/75 text-xs truncate">{googleEmail}</span>
                  </span>
                  {usesPhoto && <CheckIcon className="w-5 h-5 shrink-0 text-brand-emerald" />}
                </button>
              )}
              {AVATAR_GROUPS.map((group) => (
                <section key={group} aria-labelledby={`avatar-group-${group}`}>
                  <h3
                    id={`avatar-group-${group}`}
                    className="font-display text-sm font-bold text-brand-gold mb-2.5"
                  >
                    {t(`profile.avatarGroup.${group}`)}
                  </h3>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-x-1 gap-y-3">
                    {AVATARS.filter((a) => a.group === group).map((av) => {
                      const selected = !usesPhoto && selectedId === av.id;
                      return (
                        <button
                          type="button"
                          key={av.id}
                          onClick={() => onAvatar(av.id)}
                          disabled={saving}
                          aria-pressed={selected}
                          className="group flex flex-col items-center gap-1.5 rounded-control py-1 disabled:opacity-50"
                        >
                          <span className="relative">
                            <AvatarDisc
                              id={av.id}
                              className={`w-14 h-14 sm:w-16 sm:h-16 ring-offset-2 ring-offset-brand-deep transition-shadow ${
                                selected
                                  ? 'ring-2 ring-brand-gold'
                                  : 'group-hover:ring-2 ring-brand-gold/50'
                              }`}
                            />
                            {selected && (
                              <CheckIcon className="absolute -top-1 -right-1 w-5 h-5 p-1 rounded-full bg-brand-emerald-dim text-on-color border border-brand-deep" />
                            )}
                          </span>
                          <span
                            className={`text-xs leading-tight text-center ${selected ? 'text-white font-bold' : 'text-white/80 group-hover:text-white'}`}
                          >
                            {t(`profile.avatar.${av.id}`, { defaultValue: av.label })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
