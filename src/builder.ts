import { FFmpegError } from "./error.js";
import { probeKeyframes, probeMedia } from "./probe.js";
import type {
  Bitrate,
  BuilderState,
  FFmpegBuilderOptions,
  HwaccelType,
  Preset,
  StreamType,
} from "./types.js";

function defaultState(options: FFmpegBuilderOptions): BuilderState {
  return {
    options,
    pendingInputOptions: [],
    inputs: [],
    outputOptions: [],
    output: null,
    hwaccel: null,
    vaapiDevice: null,
    filters: [],
  };
}

export class FFmpegBuilder {
  private readonly state: BuilderState;

  constructor(options: FFmpegBuilderOptions = {}, state?: BuilderState) {
    this.state = state ?? defaultState(options);
  }

  private withState(partial: Partial<BuilderState>) {
    return new FFmpegBuilder(this.state.options, { ...this.state, ...partial });
  }

  seek(seconds: number) {
    return this.withInputOptions("-ss", String(seconds));
  }

  hwaccel(type: HwaccelType) {
    return this.withState({ hwaccel: type });
  }

  vaapiDevice(path: string) {
    return this.withState({ vaapiDevice: path });
  }

  rawInput(...args: string[]) {
    return this.withInputOptions(...args);
  }

  private withInputOptions(...args: string[]) {
    return this.withState({
      pendingInputOptions: [...this.state.pendingInputOptions, ...args],
    });
  }

  input(path: string) {
    return this.withState({
      inputs: [...this.state.inputs, { path, preOptions: this.state.pendingInputOptions }],
      pendingInputOptions: [],
    });
  }

  map(stream: string) {
    return this.withOutputOptions("-map", stream);
  }

  codec(stream: StreamType, codec: string) {
    return this.withOutputOptions(`-c:${stream}`, codec);
  }

  bitrate(stream: "v" | "a", rate: Bitrate) {
    return this.withOutputOptions(`-b:${stream}`, `${rate.value}${rate.unit}`);
  }

  preset(value: Preset) {
    return this.withOutputOptions("-preset", value);
  }

  crf(value: number) {
    return this.withOutputOptions("-crf", String(value));
  }

  duration(seconds: number) {
    return this.withOutputOptions("-t", String(seconds));
  }

  to(seconds: number) {
    return this.withOutputOptions("-to", String(seconds));
  }

  format(fmt: string) {
    return this.withOutputOptions("-f", fmt);
  }

  filter(filterString: string) {
    return this.withState({
      filters: [...this.state.filters, filterString],
    });
  }

  hls(opts: { time: number; listSize: number; segmentFilename: string }) {
    return this.withOutputOptions(
      "-f",
      "hls",
      "-hls_time",
      String(opts.time),
      "-hls_list_size",
      String(opts.listSize),
      "-hls_segment_filename",
      opts.segmentFilename,
    );
  }

  raw(...args: string[]) {
    return this.withOutputOptions(...args);
  }

  private withOutputOptions(...args: string[]) {
    return this.withState({
      outputOptions: [...this.state.outputOptions, ...args],
    });
  }

  output(path: string) {
    return this.withState({
      output: path,
    });
  }

  toArgs() {
    const args: string[] = [];

    if (this.state.options.overwrite) {
      args.push("-y");
    }

    if (this.state.hwaccel && this.state.hwaccel !== "none") {
      args.push("-hwaccel", this.state.hwaccel);
    }

    if (this.state.vaapiDevice) {
      args.push("-vaapi_device", this.state.vaapiDevice);
    }

    for (const input of this.state.inputs) {
      args.push(...input.preOptions, "-i", input.path);
    }

    const filters = [...this.state.filters];

    if (this.state.hwaccel === "vaapi") {
      const codecIdx = this.state.outputOptions.lastIndexOf("-c:v");
      const videoCodec = codecIdx >= 0 ? this.state.outputOptions[codecIdx + 1] : null;

      if (videoCodec?.endsWith("_vaapi") && !filters.some((f) => f.includes("hwupload"))) {
        filters.unshift("format=nv12,hwupload");
      }
    }

    if (filters.length > 0) {
      args.push("-vf", filters.join(","));
    }

    args.push(...this.state.outputOptions);

    if (this.state.output) {
      args.push(this.state.output);
    }

    return args;
  }

  private async runFFmpeg(ffmpegPath: string, args: string[]) {
    const resolved = this.resolveFfmpeg(ffmpegPath);
    const proc = Bun.spawn([resolved, ...args], {
      stdout: "ignore",
      stderr: "pipe",
    });

    const exitCode = await proc.exited;

    if (exitCode !== 0) {
      const stderr = await new Response(proc.stderr).text();

      throw new FFmpegError(exitCode, stderr, [resolved, ...args]);
    }
  }

  private resolveFfmpeg(path: string) {
    const resolved = Bun.which(path);

    if (!resolved) {
      throw new Error(`ffmpeg not found: ${path}`);
    }

    return resolved;
  }

  private pipeFFmpeg(ffmpegPath: string, args: string[]) {
    const resolved = this.resolveFfmpeg(ffmpegPath);

    const proc = Bun.spawn([resolved, ...args, "pipe:1"], {
      stdout: "pipe",
      stderr: "ignore",
    });

    return proc.stdout as ReadableStream<Uint8Array>;
  }

  pipe() {
    return this.pipeFFmpeg(this.state.options.ffmpegPath ?? "ffmpeg", this.toArgs());
  }

  spawn() {
    const ffmpegPath = this.state.options.ffmpegPath ?? "ffmpeg";
    const resolved = this.resolveFfmpeg(ffmpegPath);
    const args = this.toArgs();

    const proc = Bun.spawn([resolved, ...args], {
      stdout: "ignore",
      stderr: "ignore",
    });

    return {
      kill: () => proc.kill(),
      exited: proc.exited.then(() => {}),
    };
  }

  async run() {
    return await this.runFFmpeg(this.state.options.ffmpegPath ?? "ffmpeg", this.toArgs());
  }

  async probe() {
    const input = this.state.inputs[0];

    if (!input) {
      throw new Error("No input specified for probe");
    }

    return await probeMedia(this.state.options.ffprobePath ?? "ffprobe", input.path);
  }

  async probeKeyframes() {
    const input = this.state.inputs[0];

    if (!input) {
      throw new Error("No input specified for probe");
    }

    return await probeKeyframes(this.state.options.ffprobePath ?? "ffprobe", input.path);
  }
}
