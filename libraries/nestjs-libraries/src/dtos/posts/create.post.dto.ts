import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsDefined,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  Validate,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { VOICE_TONES, VoiceTone } from '@gitroom/helpers/utils/x.library';
import { Transform, Type } from 'class-transformer';
import { MediaDto } from '@gitroom/nestjs-libraries/dtos/media/media.dto';
import {
  allProviders,
  type AllProvidersSettings,
  EmptySettings,
} from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/all.providers.settings';
import { ValidContent } from '@gitroom/helpers/utils/valid.images';
import { sanitizePostContent } from '@gitroom/helpers/utils/sanitize.post.content';

export class Integration {
  @IsDefined()
  @IsString()
  id: string;
}

export class PostContent {
  @IsDefined()
  @IsString()
  @Validate(ValidContent)
  @Transform(({ value }) => sanitizePostContent(value))
  content: string;

  @IsOptional()
  @IsString()
  id: string;

  @IsOptional()
  @IsNumber()
  delay: number;

  @IsArray()
  @Type(() => MediaDto)
  @ValidateNested({ each: true })
  image: MediaDto[];
}

export class Post {
  type?: string;

  @IsDefined()
  @Type(() => Integration)
  @ValidateNested()
  integration: Integration;

  @IsDefined()
  @ArrayMinSize(1)
  @IsArray()
  @Type(() => PostContent)
  @ValidateNested({ each: true })
  value: PostContent[];

  @IsOptional()
  @IsString()
  group: string;

  // a channel that keeps a date of its own, the others use the post date
  @IsOptional()
  @IsDateString()
  date?: string;

  // the automation that answers the comments of this post, empty removes it
  @IsOptional()
  @IsString()
  automationId?: string;

  @ValidateIf((o) => o.type !== 'draft')
  @ValidateNested()
  @Type(() => EmptySettings, {
    keepDiscriminatorProperty: true,
    discriminator: {
      property: '__type',
      subTypes: allProviders(EmptySettings),
    },
  })
  settings: AllProvidersSettings;
}

class Tags {
  @IsDefined()
  @IsString()
  value: string;

  @IsDefined()
  @IsString()
  label: string;
}

// what one channel posts instead of the text of a send, like its picture
class SeriesSlotChannel {
  @IsDefined()
  @IsString()
  integration: string;

  @IsDefined()
  @IsString()
  @Transform(({ value }) => sanitizePostContent(value))
  content: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MediaDto)
  image: MediaDto[];

  // kept in the settings of the post, to redraw the picture later
  @IsOptional()
  @IsObject()
  imagePost?: Record<string, unknown>;
}

// one send of a same-day repeat, with the text that was approved for it
class SeriesSlot {
  @IsDefined()
  @IsDateString()
  date: string;

  @IsDefined()
  @IsString()
  content: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SeriesSlotChannel)
  channels?: SeriesSlotChannel[];
}

// a post that goes out every N minutes or hours during one day: every slot
// becomes its own scheduled post
class Series {
  @IsInt()
  @Min(15)
  @Max(1440)
  intervalMinutes: number;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SeriesSlot)
  slots: SeriesSlot[];
}

export class SeriesVariationsDto {
  @IsString()
  text: string;

  @IsInt()
  @Min(2)
  @Max(50)
  count: number;

  @IsOptional()
  @IsString()
  integrationId?: string;

  @IsOptional()
  @IsInt()
  @Min(50)
  @Max(5000)
  maxLength?: number;

  // the tone to write in; default: the tone saved on the voice
  @IsOptional()
  @IsIn(VOICE_TONES)
  tone?: VoiceTone;
}

export class CreatePostDto {
  @IsDefined()
  @IsIn(['draft', 'schedule', 'now', 'update'])
  type: 'draft' | 'schedule' | 'now' | 'update';

  @IsOptional()
  @IsString()
  order?: string;

  @IsDefined()
  @IsBoolean()
  shortLink: boolean;

  @IsOptional()
  @IsNumber()
  inter?: number;

  // how many times a repeating post goes out in total, null keeps repeating
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(365)
  repeatTimes?: number | null;

  @IsOptional()
  @ValidateNested()
  @Type(() => Series)
  series?: Series;

  // no longer needed to publish an already-PUBLISHED post again, accepted and ignored
  @IsOptional()
  @IsBoolean()
  republish?: boolean;

  @IsDefined()
  @IsDateString()
  date: string;

  // with no @Type the implicit conversion makes an Array out of an object,
  // Object and not Tags as the editor sends a new tag the way it was stored
  @IsArray()
  @IsDefined()
  @Type(() => Object)
  @ValidateNested({ each: true })
  tags: Tags[];

  @IsDefined()
  @Type(() => Post)
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  posts: Post[];
}
