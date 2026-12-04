'use client';

import { FC } from 'react';
import clsx from 'clsx';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { VoiceTone } from '@gitroom/helpers/utils/x.library';

// '' is the tone saved on the voice
export type ToneChoice = VoiceTone | '';

// how hard Claude pushes when it writes in a voice
export const ToneSelect: FC<{
  value: ToneChoice;
  onChange: (tone: ToneChoice) => void;
  // without it the saved tone itself is being chosen
  withDefault?: boolean;
  className?: string;
}> = ({ value, onChange, withDefault = true, className }) => {
  const t = useT();
  return (
    <select
      aria-label={t('tone', 'Tone')}
      className={clsx(
        'bg-newBgColorInner border border-newTableBorder rounded-[8px] px-[12px] py-[8px] outline-none text-textColor max-w-[240px]',
        className
      )}
      value={value}
      onChange={(e) => onChange(e.target.value as ToneChoice)}
    >
      {withDefault && (
        <option value="">{t('tone_default', 'Tone: my default')}</option>
      )}
      <option value="voice">{t('tone_voice', 'Tone: my voice')}</option>
      <option value="blunt">{t('tone_blunt', 'Tone: blunt')}</option>
      <option value="aggressive">
        {t('tone_aggressive', 'Tone: blunt and aggressive')}
      </option>
    </select>
  );
};
