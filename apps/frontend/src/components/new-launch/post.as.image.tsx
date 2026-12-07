'use client';

import React, { FC, useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  adaptCaption,
  defaultCaption,
  imageText,
  splitSlides,
} from '@gitroom/helpers/utils/post.image';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import {
  drawPost,
  slideMeasure,
} from '@gitroom/frontend/components/new-launch/screenshot.tools';

// "Post as image": channels like X post the text, the others get a picture of
// it with a short caption.

const STORAGE_KEY = 'postAsImage';
const PART_BREAK = '\n\n---\n\n';
const DEFAULT_MAX_SLIDES = 10;

export interface PostImageOptions {
  on: boolean;
  // channels the user unticked
  skip: string[];
  // null follows the text of the post
  caption: string | null;
  // whose name is on the picture when no channel keeps the text
  identity: string;
  // the new text for the pictures of a saved post, null keeps them
  text: string | null;
}

export const usePostImageOptions = () => {
  const [options, setOptions] = useState<PostImageOptions>(() => {
    let on = false;
    try {
      on = localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      // the switch is only remembered for next time
    }
    return { on, skip: [], caption: null, identity: '', text: null };
  });

  const change = useCallback((value: Partial<PostImageOptions>) => {
    if (value.on !== undefined) {
      try {
        localStorage.setItem(STORAGE_KEY, value.on ? '1' : '0');
      } catch {
        // see above
      }
    }
    setOptions((current) => ({ ...current, ...value }));
  }, []);

  return [options, change] as const;
};

const platformOf = (integration: Integrations) =>
  integration.identifier.split('-')[0];

const captionHtml = (caption: string) =>
  caption
    .split('\n')
    .map(
      (line) =>
        `<p>${line
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</p>`
    )
    .join('');

const identityOf = (selected: Integrations[], identity: string) =>
  selected.find((p) => p.postImage?.keepsText) ||
  selected.find((p) => p.id === identity) ||
  selected[0];

const drawSlides = async (parts: string[], identity: Integrations) => {
  const slides = splitSlides(parts.map(imageText), await slideMeasure());
  const verified = !!JSON.parse(identity.additionalSettings || '[]').find(
    (p: any) => p?.title === 'Verified'
  )?.value;

  return Promise.all(
    slides.map(async (slide) => {
      const canvas = document.createElement('canvas');
      await drawPost(canvas, slide, identity, 'black', { verified });
      return canvas;
    })
  );
};

// Turns the posts about to be saved into their picture versions. It uploads the
// pictures directly: the composer uploader shrinks images to 1000px.
export const useApplyPostImage = (options: PostImageOptions) => {
  const fetch = useFetch();
  const t = useT();
  // a save that fails a check and is tried again reuses the pictures
  const uploaded = useRef(new Map<string, any[]>());

  const upload = useCallback(
    async (parts: string[], identity: Integrations, maxSlides: number) => {
      const key = JSON.stringify([identity.id, parts.map(imageText)]);
      let media = uploaded.current.get(key);
      if (!media) {
        const canvases = await drawSlides(parts, identity);
        if (!canvases.length) {
          throw new Error(
            t('post_image_no_text', 'Write your post first') as string
          );
        }
        if (canvases.length <= maxSlides) {
          media = [];
          for (const [index, canvas] of canvases.entries()) {
            const blob = await new Promise<Blob | null>((resolve) =>
              canvas.toBlob(resolve, 'image/png')
            );
            const form = new FormData();
            form.append(
              'file',
              new File([blob!], `post-${Date.now()}-${index + 1}.png`, {
                type: 'image/png',
              })
            );
            const response = await fetch('/media/upload-simple', {
              method: 'POST',
              body: form,
            });
            if (!response.ok) {
              throw new Error(
                t(
                  'post_image_upload_failed',
                  'Could not upload the picture'
                ) as string
              );
            }
            const { id, path } = await response.json();
            media.push({ id, path });
          }
          uploaded.current.set(key, media);
        }
      }

      if (!media || media.length > maxSlides) {
        throw new Error(
          t(
            'post_image_too_long',
            'The post needs more slides than a channel takes. Shorten it.'
          ) as string
        );
      }

      return media;
    },
    [fetch, t]
  );

  // changes `posts` and `slots`, returns the text drawn in the pictures
  return useCallback(
    async ({
      posts,
      slots,
      selected,
      existing,
    }: {
      posts: any[];
      slots?: any[];
      selected: Integrations[];
      existing: boolean;
    }) => {
      const drawn: string[] = [];
      const find = (id: string) => selected.find((p) => p.id === id);

      if (existing) {
        if (options.text === null) {
          return drawn;
        }
        const parts = options.text.split(PART_BREAK);
        for (const post of posts) {
          const saved = post.settings?.imagePost;
          const integration = find(post.integration.id);
          if (!saved || !integration) {
            continue;
          }
          post.value[0].image = await upload(
            parts,
            find(saved.identity.id) || saved.identity,
            integration.postImage?.maxSlides || DEFAULT_MAX_SLIDES
          );
          post.settings.imagePost = { ...saved, parts };
          drawn.push(...parts);
        }
        return drawn;
      }

      if (!options.on) {
        return drawn;
      }

      const source = posts.find(
        (p) => find(p.integration.id)?.postImage?.keepsText
      );
      const identity = identityOf(selected, options.identity);
      // what is needed to draw the picture again, without the account's tokens
      const savedIdentity = {
        id: identity.id,
        name: identity.name,
        display: identity.display,
        picture: identity.picture,
        // only the tick, the other account settings stay out of the post
        additionalSettings: JSON.stringify(
          JSON.parse(identity.additionalSettings || '[]')
            .filter((p: any) => p?.title === 'Verified')
            .map(({ title, value }: any) => ({ title, value }))
        ),
      };
      const targets = posts.filter((p) => {
        const integration = find(p.integration.id);
        return (
          !integration?.postImage?.keepsText &&
          !options.skip.includes(p.integration.id)
        );
      });

      for (const post of targets) {
        const integration = find(post.integration.id)!;
        const parts: string[] = (source || post).value.map(
          (v: any) => v.content
        );
        const version = async (versionParts: string[]) => ({
          content: captionHtml(
            adaptCaption(
              options.caption ?? defaultCaption(versionParts),
              platformOf(integration),
              integration.postImage?.clickableLinks !== false
            )
          ),
          image: await upload(
            versionParts,
            identity,
            integration.postImage?.maxSlides || DEFAULT_MAX_SLIDES
          ),
          imagePost: { parts: versionParts, identity: savedIdentity },
        });

        // every send of a same-day repeat has its own text, so its own picture
        for (const slot of slots || []) {
          const send = [slot.content, ...parts.slice(1)];
          slot.channels = [
            ...(slot.channels || []),
            { integration: post.integration.id, ...(await version(send)) },
          ];
          drawn.push(...send);
        }

        const { content, image, imagePost } = await version(parts);
        post.value = [{ ...post.value[0], content, image }];
        post.settings = { ...post.settings, imagePost };
        drawn.push(...parts);
      }

      return drawn;
    },
    [options, upload]
  );
};

const Slides: FC<{ parts: string[]; identity: Integrations }> = ({
  parts,
  identity,
}) => {
  const [urls, setUrls] = useState<string[]>([]);
  const key = JSON.stringify([identity.id, parts]);

  useEffect(() => {
    let cancelled = false;
    // not on every keystroke
    const timer = setTimeout(async () => {
      const canvases = await drawSlides(parts, identity);
      if (!cancelled) {
        setUrls(canvases.map((canvas) => canvas.toDataURL('image/png')));
      }
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key]);

  return (
    <div className="flex gap-[8px] overflow-x-auto">
      {urls.map((url, index) => (
        <img
          key={index}
          src={url}
          alt={`${index + 1}`}
          className="h-[240px] rounded-[8px] border border-newBorder"
        />
      ))}
    </div>
  );
};

const field =
  'w-full bg-transparent border border-newTextColor/10 rounded-[8px] p-[8px] outline-none focus:border-[#612BD3]';

export const PostAsImage: FC<{
  options: PostImageOptions;
  onChange: (value: Partial<PostImageOptions>) => void;
  // the settings of a saved post that already has pictures
  saved?: { parts: string[]; identity: Integrations };
  existing: boolean;
}> = ({ options, onChange, saved, existing }) => {
  const t = useT();
  const { selectedIntegrations, global, internal } = useLaunchStore(
    useShallow((state) => ({
      selectedIntegrations: state.selectedIntegrations,
      global: state.global,
      internal: state.internal,
    }))
  );
  const selected = selectedIntegrations.map((p) => p.integration);
  const targets = selected.filter((p) => !p.postImage?.keepsText);
  const source = selected.find((p) => p.postImage?.keepsText);

  if (existing) {
    if (!saved) {
      return null;
    }
    const text = options.text ?? saved.parts.map(imageText).join(PART_BREAK);
    return (
      <div className="flex flex-col gap-[10px] border border-newBorder rounded-[12px] p-[12px] mb-[16px] text-[14px]">
        <label className="flex flex-col gap-[6px]">
          <span className="font-[600]">
            {t('post_image_saved_text', 'Text in the picture')}
          </span>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => onChange({ text: e.target.value })}
            className={field}
          />
        </label>
        {options.text !== null && (
          <Slides
            parts={text.split(PART_BREAK)}
            identity={saved.identity}
          />
        )}
      </div>
    );
  }

  if (!targets.length) {
    return null;
  }

  const sourceValues =
    internal.find((p) => p.integration.id === (source || targets[0]).id)
      ?.integrationValue || global;
  const parts = sourceValues.map((p) => p.content);
  const caption = options.caption ?? defaultCaption(parts);
  const identity = identityOf(selected, options.identity);

  return (
    <div className="flex flex-col gap-[10px] border border-newBorder rounded-[12px] p-[12px] mb-[16px] text-[14px]">
      <label className="flex items-center gap-[8px] font-[600] cursor-pointer">
        <input
          type="checkbox"
          checked={options.on}
          onChange={(e) => onChange({ on: e.target.checked })}
        />
        {t('post_as_image', 'Post as image on other channels')}
      </label>

      {options.on && (
        <>
          <div className="flex flex-wrap gap-[12px]">
            {targets.map((channel) => (
              <label
                key={channel.id}
                className="flex items-center gap-[6px] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={!options.skip.includes(channel.id)}
                  onChange={(e) =>
                    onChange({
                      skip: e.target.checked
                        ? options.skip.filter((id) => id !== channel.id)
                        : [...options.skip, channel.id],
                    })
                  }
                />
                {channel.name} ({platformOf(channel)})
              </label>
            ))}
          </div>

          {!source && (
            <label className="flex flex-col gap-[6px]">
              {t('post_image_identity', 'Name on the picture')}
              <select
                value={identity.id}
                onChange={(e) => onChange({ identity: e.target.value })}
                className={field}
              >
                {selected.map((channel) => (
                  <option key={channel.id} value={channel.id}>
                    {channel.name} ({platformOf(channel)})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex flex-col gap-[6px]">
            {t('post_image_caption', 'Caption')}
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => onChange({ caption: e.target.value })}
              className={field}
            />
          </label>
          <div className="text-[12px] opacity-70">
            {t(
              'post_image_links_note',
              'Links are tagged for each channel. Where they cannot be clicked, the caption says "Link in bio".'
            )}
          </div>

          {!!parts.join('').trim() && (
            <Slides parts={parts} identity={identity} />
          )}
        </>
      )}
    </div>
  );
};
