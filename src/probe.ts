import { FFmpegError } from "./error.js";
import type { ProbeResult, Stream, Format, Disposition } from "./types.js";

function resolveFfprobe(path: string) {
  const resolved = Bun.which(path);

  if (!resolved) {
    throw new Error(`ffprobe not found: ${path}`);
  }

  return resolved;
}

type RawDisposition = {
  default: number;
  dub: number;
  original: number;
  comment: number;
  lyrics: number;
  karaoke: number;
  forced: number;
  hearing_impaired: number;
  visual_impaired: number;
  clean_effects: number;
  attached_pic: number;
  timed_thumbnails: number;
  non_diegetic: number;
  captions: number;
  descriptions: number;
  metadata: number;
  dependent: number;
  still_image: number;
  multilayer: number;
};

type RawFormat = {
  filename: string;
  nb_streams: number;
  nb_programs: number;
  format_name: string;
  format_long_name: string;
  start_time: string;
  duration: string;
  size: string;
  bit_rate: string;
};

type RawStream = {
  index: number;
  codec_name: string;
  codec_long_name: string;
  codec_type: string;
  width?: number;
  height?: number;
  coded_width?: number;
  coded_height?: number;
  display_aspect_ratio?: string;
  pix_fmt?: string;
  level?: number;
  r_frame_rate?: string;
  avg_frame_rate?: string;
  sample_fmt?: string;
  sample_rate?: string;
  channels?: number;
  channel_layout?: string;
  time_base: string;
  start_pts: number;
  start_time: string;
  duration_ts: number;
  duration: string;
  bit_rate?: string;
  nb_frames?: string;
  tags?: Record<string, string>;
  disposition?: RawDisposition;
  profile?: string;
  color_transfer?: string;
};

type RawProbeResult = {
  format: RawFormat;
  streams: RawStream[];
};

function toNumber(value: string | undefined) {
  if (value === undefined) {
    return 0;
  }

  return Number(value);
}

function parseFramerate(value: string | undefined) {
  if (!value) {
    return 0;
  }

  const parts = value.split("/").map(Number);
  const num = parts[0] ?? 0;
  const den = parts[1];

  if (den) {
    return num / den;
  }

  return num;
}

function parseBitrate(bitRate: string | undefined, tags: Record<string, string> | undefined) {
  const direct = toNumber(bitRate);

  if (direct > 0) {
    return direct;
  }

  return toNumber(tags?.BPS);
}

function normalizeDisposition(raw: RawDisposition): Disposition {
  return {
    default: raw.default === 1,
    dub: raw.dub === 1,
    original: raw.original === 1,
    comment: raw.comment === 1,
    lyrics: raw.lyrics === 1,
    karaoke: raw.karaoke === 1,
    forced: raw.forced === 1,
    hearing_impaired: raw.hearing_impaired === 1,
    visual_impaired: raw.visual_impaired === 1,
    clean_effects: raw.clean_effects === 1,
    attached_pic: raw.attached_pic === 1,
    timed_thumbnails: raw.timed_thumbnails === 1,
    non_diegetic: raw.non_diegetic === 1,
    captions: raw.captions === 1,
    descriptions: raw.descriptions === 1,
    metadata: raw.metadata === 1,
    dependent: raw.dependent === 1,
    still_image: raw.still_image === 1,
    multilayer: raw.multilayer === 1,
  };
}

function normalizeFormat(raw: RawFormat): Format {
  return {
    filename: raw.filename,
    nb_streams: raw.nb_streams,
    nb_programs: raw.nb_programs,
    format_name: raw.format_name,
    format_long_name: raw.format_long_name,
    start_time: toNumber(raw.start_time),
    duration: toNumber(raw.duration),
    size: toNumber(raw.size),
    bit_rate: toNumber(raw.bit_rate),
  };
}

function normalizeStream(raw: RawStream): Stream {
  const base = {
    index: raw.index,
    codec_name: raw.codec_name,
    codec_long_name: raw.codec_long_name,
    time_base: raw.time_base,
    start_pts: raw.start_pts,
    start_time: toNumber(raw.start_time),
    duration_ts: raw.duration_ts,
    duration: toNumber(raw.duration),
    tags: raw.tags,
    disposition: raw.disposition ? normalizeDisposition(raw.disposition) : undefined,
    profile: raw.profile,
  };

  switch (raw.codec_type) {
    case "video":
      return {
        ...base,
        codec_type: "video",
        width: raw.width!,
        height: raw.height!,
        coded_width: raw.coded_width!,
        coded_height: raw.coded_height!,
        display_aspect_ratio: raw.display_aspect_ratio!,
        pix_fmt: raw.pix_fmt!,
        level: raw.level!,
        framerate: parseFramerate(raw.avg_frame_rate),
        bit_rate: parseBitrate(raw.bit_rate, raw.tags),
        nb_frames: toNumber(raw.nb_frames),
        color_transfer: raw.color_transfer,
      };
    case "audio":
      return {
        ...base,
        codec_type: "audio",
        sample_fmt: raw.sample_fmt!,
        sample_rate: toNumber(raw.sample_rate),
        channels: raw.channels!,
        channel_layout: raw.channel_layout!,
        bit_rate: parseBitrate(raw.bit_rate, raw.tags),
        nb_frames: toNumber(raw.nb_frames),
      };
    case "subtitle":
      return {
        ...base,
        codec_type: "subtitle",
      };
    default:
      return {
        ...base,
        codec_type: "subtitle",
      };
  }
}

export async function probeKeyframes(ffprobePath: string, input: string) {
  const resolved = resolveFfprobe(ffprobePath);
  const args = [
    "-v",
    "quiet",
    "-select_streams",
    "v:0",
    "-show_entries",
    "packet=pts_time,flags",
    "-of",
    "csv=p=0",
    input,
  ];
  const proc = Bun.spawn([resolved, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  if (exitCode !== 0) {
    throw new FFmpegError(exitCode, stderr, [resolved, ...args]);
  }

  return stdout
    .split("\n")
    .filter((line) => line.includes(",K"))
    .map((line) => parseFloat(line));
}

export async function probeMedia(ffprobePath: string, input: string) {
  const resolved = resolveFfprobe(ffprobePath);
  const args = ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", input];
  const proc = Bun.spawn([resolved, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  if (exitCode !== 0) {
    throw new FFmpegError(exitCode, stderr, [resolved, ...args]);
  }

  let raw: RawProbeResult;

  try {
    raw = JSON.parse(stdout);
  } catch {
    throw new FFmpegError(1, `Failed to parse ffprobe output: ${stdout}`, [resolved, ...args]);
  }

  return {
    format: normalizeFormat(raw.format),
    streams: raw.streams.map(normalizeStream),
  } satisfies ProbeResult;
}
