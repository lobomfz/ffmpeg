# @lobomfz/ffmpeg

A strongly-typed FFmpeg CLI wrapper for Bun. API inspired by Kysely.

## API

### Constructor

```typescript
const ffmpeg = new FFmpegBuilder(options?)
```

Options:

- `overwrite?: boolean` - adds -y flag
- `ffmpegPath?: string` - custom ffmpeg binary path
- `ffprobePath?: string` - custom ffprobe binary path

### Builder Methods (chainable, return new instance)

Input options (before -i):

- `seek(seconds: number)` - seek to position (-ss)
- `rawInput(...args: string[])` - raw args before input

Input:

- `input(path: string)` - add input file (-i)

Output options (after -i):

- `map(stream: string)` - map stream (-map)
- `codec(stream: "v" | "a" | "s", codec: string)` - set codec (-c:v, -c:a, -c:s)
- `bitrate(stream: "v" | "a", rate: { value: number, unit: "k" | "M" })` - set bitrate (-b:v, -b:a)
- `preset(value: Preset)` - x264 preset (ultrafast to placebo)
- `crf(value: number)` - constant rate factor
- `duration(seconds: number)` - output duration (-t)
- `format(fmt: string)` - output format (-f)
- `raw(...args: string[])` - raw output args

Output:

- `output(path: string)` - set output path

### Terminal Methods

- `toArgs()` - returns command args array (for debugging)
- `run()` - execute and wait for completion
- `pipe()` - returns ReadableStream<Uint8Array> for streaming
- `probe()` - get media info via ffprobe (typed result)

## Usage Examples

### Probe media file

```typescript
const ffmpeg = new FFmpegBuilder();
const info = await ffmpeg.input("/media/movie.mkv").probe();

console.log(info.format.duration); // number
console.log(info.streams[0].codec_type); // "video" | "audio" | "subtitle"

// Stream metadata
const video = info.streams.find((s) => s.codec_type === "video");
console.log(video?.profile); // "High" | "Main" | etc
console.log(video?.tags?.language); // "eng" | "por" | etc
console.log(video?.disposition?.forced); // boolean
console.log(video?.color_transfer); // "smpte2084" (HDR10) | "arib-std-b67" (HLG)
```

### Demux video track

```typescript
const ffmpeg = new FFmpegBuilder({ overwrite: true });

await ffmpeg
  .input("/media/movie.mkv")
  .map("0:0")
  .codec("v", "copy")
  .output("/tracks/video.mkv")
  .run();
```

### HLS segment with streaming response

```typescript
const ffmpeg = new FFmpegBuilder({ overwrite: true });

const stream = ffmpeg
  .seek(50)
  .input("/tracks/video.mkv")
  .duration(10)
  .codec("v", "libx264")
  .preset("ultrafast")
  .crf(23)
  .format("mpegts")
  .pipe();

return new Response(stream);
```

### Convert subtitles

```typescript
await ffmpeg.input("/media/subs.srt").codec("s", "webvtt").output("/media/subs.vtt").run();
```

### Error handling

```typescript
import { FFmpegBuilder, FFmpegError } from "@lobomfz/ffmpeg";

try {
  await ffmpeg.input("/invalid.mkv").run();
} catch (e) {
  if (e instanceof FFmpegError) {
    console.log(e.code); // exit code
    console.log(e.stderr); // ffmpeg stderr output
    console.log(e.command); // full command array
  }
}
```

## Types Exported

- `FFmpegBuilder` - main class
- `FFmpegError` - error class with code, stderr, command
- `FFmpegBuilderOptions` - constructor options
- `Bitrate` - { value: number, unit: "k" | "M" }
- `StreamType` - "v" | "a" | "s"
- `Preset` - x264 presets union
- `ProbeResult` - probe output
- `Format` - media format info
- `Stream` - VideoStream | AudioStream | SubtitleStream
- `VideoStream`, `AudioStream`, `SubtitleStream` - discriminated by codec_type
- `Disposition` - stream disposition flags (forced, default, etc)

## Requirements

- Bun runtime
- FFmpeg installed and in PATH (or custom path via options)

## Installation

```bash
bun add @lobomfz/ffmpeg
```
