import { test, expect, describe, afterEach } from "bun:test";
import { existsSync, unlinkSync } from "node:fs";
import { FFmpegBuilder } from "../../src/builder";
import { FIXTURES_DIR, SAMPLE_VIDEO } from "../fixtures/setup";

const OUTPUT_FILE = `${FIXTURES_DIR}/vaapi-output.mp4`;
const OUTPUT_TS = `${FIXTURES_DIR}/vaapi-output.ts`;
const VAAPI_DEVICE = "/dev/dri/renderD128";

const vaapiAvailable = existsSync(VAAPI_DEVICE);

describe.skipIf(!vaapiAvailable)("VAAPI Hardware Acceleration", () => {
  afterEach(() => {
    for (const file of [OUTPUT_FILE, OUTPUT_TS]) {
      if (existsSync(file)) {
        unlinkSync(file);
      }
    }
  });

  test("transcodes with h264_vaapi encoder", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .hwaccel("vaapi")
      .vaapiDevice(VAAPI_DEVICE)
      .input(SAMPLE_VIDEO)
      .filter("format=nv12,hwupload")
      .codec("v", "h264_vaapi")
      .codec("a", "aac")
      .output(OUTPUT_FILE)
      .run();

    expect(existsSync(OUTPUT_FILE)).toBe(true);

    const probe = await new FFmpegBuilder().input(OUTPUT_FILE).probe();
    const video = probe.streams.find((s) => s.codec_type === "video");

    expect(video?.codec_name).toBe("h264");
  });

  test("transcodes with hevc_vaapi encoder", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .hwaccel("vaapi")
      .vaapiDevice(VAAPI_DEVICE)
      .input(SAMPLE_VIDEO)
      .filter("scale=384:-2,format=nv12,hwupload")
      .codec("v", "hevc_vaapi")
      .codec("a", "aac")
      .output(OUTPUT_FILE)
      .run();

    expect(existsSync(OUTPUT_FILE)).toBe(true);

    const probe = await new FFmpegBuilder().input(OUTPUT_FILE).probe();
    const video = probe.streams.find((s) => s.codec_type === "video");

    expect(video?.codec_name).toBe("hevc");
  });

  test("supports quality parameter via raw()", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .hwaccel("vaapi")
      .vaapiDevice(VAAPI_DEVICE)
      .input(SAMPLE_VIDEO)
      .filter("format=nv12,hwupload")
      .codec("v", "h264_vaapi")
      .raw("-qp", "23")
      .format("mpegts")
      .output(OUTPUT_TS)
      .run();

    expect(existsSync(OUTPUT_TS)).toBe(true);
  });

  test("pipes mpegts stream with vaapi encoding", async () => {
    const stream = new FFmpegBuilder()
      .hwaccel("vaapi")
      .vaapiDevice(VAAPI_DEVICE)
      .input(SAMPLE_VIDEO)
      .duration(1)
      .filter("format=nv12,hwupload")
      .codec("v", "h264_vaapi")
      .raw("-qp", "23")
      .format("mpegts")
      .pipe();

    const chunks: Uint8Array[] = [];

    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    const totalBytes = chunks.reduce((sum, c) => sum + c.length, 0);

    expect(totalBytes).toBeGreaterThan(0);
  });

  test("hwaccel order is flexible (input before hwaccel)", async () => {
    let cmd = new FFmpegBuilder({ overwrite: true }).input(SAMPLE_VIDEO);

    cmd = cmd
      .hwaccel("vaapi")
      .vaapiDevice(VAAPI_DEVICE)
      .filter("format=nv12,hwupload")
      .codec("v", "h264_vaapi")
      .codec("a", "aac")
      .output(OUTPUT_FILE);

    await cmd.run();

    expect(existsSync(OUTPUT_FILE)).toBe(true);
  });
});

describe("filter() chaining", () => {
  const THUMB_OUTPUT = `${FIXTURES_DIR}/thumbnail.jpg`;

  afterEach(() => {
    if (existsSync(THUMB_OUTPUT)) {
      unlinkSync(THUMB_OUTPUT);
    }
  });

  test("chains multiple filters with comma separator", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .input(SAMPLE_VIDEO)
      .filter("fps=1")
      .filter("scale=160:-1")
      .raw("-frames:v", "1")
      .output(THUMB_OUTPUT)
      .run();

    expect(existsSync(THUMB_OUTPUT)).toBe(true);
  });

  test("single filter string with commas works", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .input(SAMPLE_VIDEO)
      .filter("fps=1,scale=160:-1")
      .raw("-frames:v", "1")
      .output(THUMB_OUTPUT)
      .run();

    expect(existsSync(THUMB_OUTPUT)).toBe(true);
  });
});
