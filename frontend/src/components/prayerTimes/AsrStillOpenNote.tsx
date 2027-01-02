import { Trans } from 'react-i18next';
import ExtLink from '../ExtLink.js';

/** In the forbidden minutes before sunset: today's ʿAṣr is the exception (Sahih al-Bukhari 579), and is not to be
 * left this late without a need (Sahih Muslim 622 blames waiting for it). Shown only while those minutes run. */
export default function AsrStillOpenNote({ className }: { className: string }) {
  return (
    <p className={className}>
      <Trans
        i18nKey="prayerTimes.asrStillOpen"
        defaults="If you have not prayed today's Asr, pray it now, before sunset (<1>Bukhārī 579</1>). Do not leave it this late without a need (<2>Muslim 622</2>)."
        components={{
          1: (
            <ExtLink
              href="https://sunnah.com/bukhari:579"
              className="underline underline-offset-2"
            />
          ),
          2: (
            <ExtLink
              href="https://sunnah.com/muslim:622"
              className="underline underline-offset-2"
            />
          ),
        }}
      />
    </p>
  );
}
