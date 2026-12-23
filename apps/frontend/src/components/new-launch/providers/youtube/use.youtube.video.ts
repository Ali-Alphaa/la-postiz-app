'use client';

import { useEffect, useState } from 'react';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { useMediaDirectory } from '@gitroom/react/helpers/use.media.directory';
import {
  getYoutubeFormat,
  YoutubeFormat,
} from '@gitroom/helpers/utils/youtube.format';

// reads the attached video's size and length to tell what YouTube will make of
// it, null until there is a readable video
export const useYoutubeVideo = (path?: string): YoutubeFormat | null => {
  const mediaDir = useMediaDirectory();
  const [format, setFormat] = useState<YoutubeFormat | null>(null);
  const src = hasExtension(path, 'mp4') ? mediaDir.set(path!) : '';

  useEffect(() => {
    setFormat(null);
    if (!src) {
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      if (video.videoWidth && video.videoHeight) {
        setFormat(
          getYoutubeFormat(
            video.videoWidth,
            video.videoHeight,
            video.duration
          )
        );
      }
    };
    video.src = src;

    return () => {
      video.onloadedmetadata = null;
      video.removeAttribute('src');
      video.load();
    };
  }, [src]);

  return format;
};
