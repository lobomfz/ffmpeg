import { test, expect, describe } from "bun:test";

import { FFmpegBuilder } from "../../src/builder";

describe("FFmpegBuilder.hls()", () => {
  test("hls with all options produces correct args", () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input("/media/video.mkv")
      .codec("v", "copy")
      .hls({ time: 6, listSize: 0, segmentFilename: "/tmp/seg_%03d.ts" })
      .output("/tmp/video.m3u8")
      .toArgs();

    expect(args).toEqual([
      "-y",
      "-i",
      "/media/video.mkv",
      "-c:v",
      "copy",
      "-f",
      "hls",
      "-hls_time",
      "6",
      "-hls_list_size",
      "0",
      "-hls_segment_filename",
      "/tmp/seg_%03d.ts",
      "/tmp/video.m3u8",
    ]);
  });

  test("hls composes with multiple inputs, map, and codec", () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input("/media/video.mkv")
      .input("/media/audio.mka")
      .map("0:v:0")
      .map("1:a:0")
      .codec("v", "copy")
      .codec("a", "copy")
      .hls({ time: 4, listSize: 5, segmentFilename: "/tmp/seg_%03d.ts" })
      .output("/tmp/video.m3u8")
      .toArgs();

    expect(args).toEqual([
      "-y",
      "-i",
      "/media/video.mkv",
      "-i",
      "/media/audio.mka",
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "copy",
      "-f",
      "hls",
      "-hls_time",
      "4",
      "-hls_list_size",
      "5",
      "-hls_segment_filename",
      "/tmp/seg_%03d.ts",
      "/tmp/video.m3u8",
    ]);
  });
});
