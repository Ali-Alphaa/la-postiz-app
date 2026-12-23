// YouTube has no "this is a Short" switch: it decides from the file itself.
// Square or vertical and up to three minutes is a Short, anything else is a
// normal video.
export const YOUTUBE_SHORT_MAX_SECONDS = 180;
export const YOUTUBE_DESCRIPTION_MAX_LENGTH = 5000;

// added to the end of every description, editable per post
export const YOUTUBE_DEFAULT_FOOTER = `Free trading tools and guides: https://thesigmatrader.com/free/?src=youtube

Trading futures and forex involves substantial risk of loss. Past results don't predict future results. Educational content only, not financial advice.`;

// YouTube counts the description in bytes, so an emoji is more than one
export const youtubeDescriptionLength = (description: string) =>
  new TextEncoder().encode(description).length;

export type YoutubeFormat = 'short' | 'video' | 'long-vertical';

export function getYoutubeFormat(
  width: number,
  height: number,
  seconds: number
): YoutubeFormat {
  if (height < width) {
    return 'video';
  }

  return seconds <= YOUTUBE_SHORT_MAX_SECONDS ? 'short' : 'long-vertical';
}

export function buildYoutubeDescription(
  message: string | undefined,
  footer: string | undefined
): string {
  return [message?.trimEnd(), footer?.trim()].filter(Boolean).join('\n\n');
}
