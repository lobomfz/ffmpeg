export type FFmpegBuilderOptions = {
  overwrite?: boolean;
  ffmpegPath?: string;
  ffprobePath?: string;
};

export type HwaccelType = "vaapi" | "auto" | "none";

export type InputEntry = {
  path: string;
  preOptions: string[];
};

export type BuilderState = {
  options: FFmpegBuilderOptions;
  pendingInputOptions: string[];
  inputs: InputEntry[];
  outputOptions: string[];
  output: string | null;
  hwaccel: HwaccelType | null;
  vaapiDevice: string | null;
  filters: string[];
};

export type Bitrate = {
  value: number;
  unit: "k" | "M";
};

export type StreamType = "v" | "a" | "s";

export type Preset =
  | "ultrafast"
  | "superfast"
  | "veryfast"
  | "faster"
  | "fast"
  | "medium"
  | "slow"
  | "slower"
  | "veryslow"
  | "placebo";

export type Format = {
  filename: string;
  nb_streams: number;
  nb_programs: number;
  format_name: string;
  format_long_name: string;
  start_time: number;
  duration: number;
  size: number;
  bit_rate: number;
};

export type Disposition = {
  default: boolean;
  dub: boolean;
  original: boolean;
  comment: boolean;
  lyrics: boolean;
  karaoke: boolean;
  forced: boolean;
  hearing_impaired: boolean;
  visual_impaired: boolean;
  clean_effects: boolean;
  attached_pic: boolean;
  timed_thumbnails: boolean;
  non_diegetic: boolean;
  captions: boolean;
  descriptions: boolean;
  metadata: boolean;
  dependent: boolean;
  still_image: boolean;
  multilayer: boolean;
};

export type VideoStream = {
  index: number;
  codec_name: string;
  codec_long_name: string;
  codec_type: "video";
  width: number;
  height: number;
  coded_width: number;
  coded_height: number;
  display_aspect_ratio: string;
  pix_fmt: string;
  level: number;
  framerate: number;
  time_base: string;
  start_pts: number;
  start_time: number;
  duration_ts: number;
  duration: number;
  bit_rate: number;
  nb_frames: number;
  tags?: Record<string, string>;
  disposition?: Disposition;
  profile?: string;
  color_transfer?: string;
};

export type AudioStream = {
  index: number;
  codec_name: string;
  codec_long_name: string;
  codec_type: "audio";
  sample_fmt: string;
  sample_rate: number;
  channels: number;
  channel_layout: string;
  time_base: string;
  start_pts: number;
  start_time: number;
  duration_ts: number;
  duration: number;
  bit_rate: number;
  nb_frames: number;
  tags?: Record<string, string>;
  disposition?: Disposition;
  profile?: string;
};

export type SubtitleStream = {
  index: number;
  codec_name: string;
  codec_long_name: string;
  codec_type: "subtitle";
  time_base: string;
  start_pts: number;
  start_time: number;
  duration_ts: number;
  duration: number;
  tags?: Record<string, string>;
  disposition?: Disposition;
  profile?: string;
};

export type Stream = VideoStream | AudioStream | SubtitleStream;

export type ProbeResult = {
  format: Format;
  streams: Stream[];
};
