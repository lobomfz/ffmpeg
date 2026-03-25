import { test, expect, describe } from "bun:test";
import { FFmpegBuilder } from "../../src/builder";
import { SAMPLE_VIDEO, SAMPLE_SRT } from "../fixtures/setup";

describe("FFmpegBuilder.probe()", () => {
  test("probes video file and returns correct format", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();

    expect(result.format.format_name).toContain("matroska");
    expect(result.format.duration).toBeCloseTo(1, 0);
    expect(typeof result.format.bit_rate).toBe("number");
    expect(typeof result.format.size).toBe("number");
  });

  test("probes video file and returns video stream", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();

    const videoStream = result.streams.find((s) => s.codec_type === "video");

    expect(videoStream).toBeDefined();
    expect(videoStream!.codec_type).toBe("video");

    if (videoStream?.codec_type === "video") {
      expect(videoStream.width).toBe(320);
      expect(videoStream.height).toBe(240);
      expect(typeof videoStream.duration).toBe("number");
    }
  });

  test("probes video file and returns audio stream", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();

    const audioStream = result.streams.find((s) => s.codec_type === "audio");

    expect(audioStream).toBeDefined();
    expect(audioStream!.codec_type).toBe("audio");

    if (audioStream?.codec_type === "audio") {
      expect(audioStream.codec_name).toBe("aac");
      expect(typeof audioStream.sample_rate).toBe("number");
      expect(typeof audioStream.channels).toBe("number");
    }
  });

  test("throws error for non-existent file", async () => {
    await expect(() => new FFmpegBuilder().input("/nonexistent/file.mkv").probe()).toThrow();
  });

  test("throws error when no input specified", async () => {
    await expect(() => new FFmpegBuilder().probe()).toThrow("No input specified for probe");
  });

  test("probe returns tags object", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();
    const stream = result.streams[0];

    expect(stream.tags).toBeDefined();
    expect(typeof stream.tags).toBe("object");
  });

  test("probe returns disposition with boolean flags", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();
    const stream = result.streams[0];

    expect(stream.disposition).toBeDefined();
    expect(typeof stream.disposition!.forced).toBe("boolean");
    expect(typeof stream.disposition!.default).toBe("boolean");
  });

  test("probe returns profile string", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();
    const stream = result.streams[0];

    expect(stream.profile).toBeDefined();
    expect(typeof stream.profile).toBe("string");
  });

  test("probe returns framerate as number", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();
    const video = result.streams.find((s) => s.codec_type === "video");

    expect(video).toBeDefined();
    if (video?.codec_type === "video") {
      expect(typeof video.framerate).toBe("number");
      expect(video.framerate).toBeGreaterThan(0);
    }
  });

  test("probe returns bit_rate as number", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();
    const video = result.streams.find((s) => s.codec_type === "video");
    const audio = result.streams.find((s) => s.codec_type === "audio");

    if (video?.codec_type === "video") {
      expect(typeof video.bit_rate).toBe("number");
    }

    if (audio?.codec_type === "audio") {
      expect(typeof audio.bit_rate).toBe("number");
    }
  });

  test("probes subtitle file and returns subtitle stream", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_SRT).probe();
    const sub = result.streams.find((s) => s.codec_type === "subtitle");

    expect(sub).toBeDefined();
    expect(sub!.codec_type).toBe("subtitle");
    expect(sub!.codec_name).toBe("subrip");
  });

  test("probe format fields are numbers after normalization", async () => {
    const result = await new FFmpegBuilder().input(SAMPLE_VIDEO).probe();

    expect(typeof result.format.start_time).toBe("number");
    expect(typeof result.format.duration).toBe("number");
    expect(typeof result.format.size).toBe("number");
    expect(typeof result.format.bit_rate).toBe("number");
    expect(typeof result.format.nb_streams).toBe("number");
    expect(typeof result.format.nb_programs).toBe("number");
  });
});
