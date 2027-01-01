'use client';

import { FC, useMemo } from 'react';
import {
  PostComment,
  withProvider,
} from '@gitroom/frontend/components/new-launch/providers/high.order.provider';
import { YoutubeSettingsDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/youtube.settings.dto';
import { useSettings } from '@gitroom/frontend/components/launches/helpers/use.values';
import { Input } from '@gitroom/react/form/input';
import { MediumTags } from '@gitroom/frontend/components/new-launch/providers/medium/medium.tags';
import { useWatch } from 'react-hook-form';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Select } from '@gitroom/react/form/select';
import { Checkbox } from '@gitroom/react/form/checkbox';
import { YoutubePreview } from '@gitroom/frontend/components/new-launch/providers/youtube/youtube.preview';
import { Textarea } from '@gitroom/react/form/textarea';
import { useIntegration } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { useYoutubeVideo } from '@gitroom/frontend/components/new-launch/providers/youtube/use.youtube.video';
import {
  buildYoutubeDescription,
  YOUTUBE_DEFAULT_FOOTER,
  YOUTUBE_DESCRIPTION_MAX_LENGTH,
  youtubeDescriptionLength,
} from '@gitroom/helpers/utils/youtube.format';
import { stripHtmlValidation } from '@gitroom/helpers/utils/strip.html.validation';
const type = [
  {
    label: 'Public',
    value: 'public',
  },
  {
    label: 'Private',
    value: 'private',
  },
  {
    label: 'Unlisted',
    value: 'unlisted',
  },
];

const madeForKids = [
  {
    label: 'No',
    value: 'no',
  },
  {
    label: 'Yes',
    value: 'yes',
  },
];
const YoutubeSettings: FC = () => {
  const t = useT();
  const { register, control, setValue, getValues } = useSettings();
  const { value } = useIntegration();
  const format = useYoutubeVideo(value?.[0]?.image?.[0]?.path);
  // the thumbnail is set from the media settings now, older posts may still
  // carry one here, and it wins over the media thumbnail
  const thumbnail = useWatch({ control, name: 'thumbnail' });
  // the post text is the video description (snippet.description), cleaned
  // the same way as when it is posted
  const description = useMemo(() => {
    const content = value?.[0]?.content || '';
    return stripHtmlValidation(
      'normal',
      content,
      true,
      false,
      !/<\/?[a-z][\s\S]*>/i.test(content)
    ).trim();
  }, [value]);
  // the watcher stays empty until the field is edited, the default is only in
  // the form values
  const watchedFooter = useWatch({ control, name: 'footer' });
  const footer = watchedFooter ?? getValues('footer');
  const descriptionLength = youtubeDescriptionLength(
    buildYoutubeDescription(description, footer)
  );
  return (
    <div className="flex flex-col">
      {format === 'short' && (
        <div className="mb-[12px] text-[13px] font-[600]">
          {t('youtube_format_short', 'This will post as a YouTube Short.')}
        </div>
      )}
      {format === 'video' && (
        <div className="mb-[12px] text-[13px] font-[600]">
          {t(
            'youtube_format_video',
            'This will post as a normal video. Shorts need a square or vertical video of up to 3 minutes.'
          )}
        </div>
      )}
      {format === 'long-vertical' && (
        <div className="mb-[12px] text-[13px] font-[600] text-yellow-500">
          {t(
            'youtube_format_long_vertical',
            'This video is over 3 minutes, so YouTube will post it as a normal video, not a Short.'
          )}
        </div>
      )}
      <Input label="Title" {...register('title')} maxLength={100} />
      <div className="flex flex-col gap-[6px] mb-[18px]">
        <div className="text-[14px]">
          {t('label_description', 'Description')}
        </div>
        {!!description && (
          <div
            dir="auto"
            className="bg-newBgColorInner border-newTableBorder border rounded-[8px] px-[16px] py-[10px] text-[14px] text-textColor whitespace-pre-line break-words line-clamp-3"
          >
            {description}
          </div>
        )}
        <div className="text-[12px] opacity-70">
          {t(
            'youtube_description_is_post_text',
            'Your post text is the video description. Edit it in the editor.'
          )}
        </div>
      </div>
      <Select
        label="Privacy Status"
        {...register('type', {
          value: 'public',
        })}
      >
        {type.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </Select>
      <Select
        label="Made for kids"
        {...register('selfDeclaredMadeForKids', {
          value: 'no',
        })}
      >
        {madeForKids.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </Select>
      <MediumTags label="Tags" {...register('tags')} />
      <Textarea
        label="Description footer"
        {...register('footer', {
          value: YOUTUBE_DEFAULT_FOOTER,
        })}
      />
      {descriptionLength > YOUTUBE_DESCRIPTION_MAX_LENGTH && (
        <div className="text-[12px] text-yellow-500">
          {t(
            'youtube_description_too_long',
            'The description and footer together are too long for YouTube (5000 characters).'
          )}
        </div>
      )}
      <div className="mt-[18px]">
        <Checkbox
          label={t(
            'youtube_made_with_ai',
            'Made with AI (realistic altered or synthetic content)'
          )}
          {...register('made_with_ai')}
        />
      </div>
      {!!thumbnail?.path && (
        <div className="mt-[20px] flex items-center gap-[10px] text-[12px]">
          <div className="flex-1">
            {t(
              'youtube_thumbnail_overrides_media',
              'This post has a YouTube-specific thumbnail, which overrides the thumbnail set in the media settings.'
            )}
          </div>
          <div
            onClick={() =>
              setValue('thumbnail', undefined, { shouldDirty: true })
            }
            className="cursor-pointer text-[#FF3F3F] font-[600]"
          >
            {t('remove', 'Remove')}
          </div>
        </div>
      )}
    </div>
  );
};
export default withProvider({
  postComment: PostComment.COMMENT,
  comments: 'no-media',
  minimumCharacters: [],
  SettingsComponent: YoutubeSettings,
  CustomPreviewComponent: YoutubePreview,
  dto: YoutubeSettingsDto,
  maximumCharacters: 5000,
});
