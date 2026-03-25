import { test, expect, describe } from "bun:test";
import { FFmpegBuilder } from "../../src/builder";
import { SAMPLE_VIDEO, SAMPLE_SRT } from "../fixtures/setup";

describe("FFmpegBuilder.pipe()", () => {
  test("streams video bytes", async () => {
    const stream = new FFmpegBuilder({ overwrite: true })
      .input(SAMPLE_VIDEO)
      .duration(0.5)
      .codec("v", "libx264")
      .preset("ultrafast")
      .codec("a", "aac")
      .format("mpegts")
      .pipe();

    const chunks: Uint8Array[] = [];

    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);

    expect(totalBytes).toBeGreaterThan(0);
    expect(chunks.length).toBeGreaterThan(0);
  });

  test("streams raw video data", async () => {
    const stream = new FFmpegBuilder({ overwrite: true })
      .input(SAMPLE_VIDEO)
      .duration(0.1)
      .codec("v", "rawvideo")
      .raw("-pix_fmt", "rgb24")
      .format("rawvideo")
      .pipe();

    const chunks: Uint8Array[] = [];

    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);

    expect(totalBytes).toBeGreaterThan(0);
  });

  test("converts SRT to VTT and outputs expected content", async () => {
    const stream = new FFmpegBuilder({ overwrite: true }).input(SAMPLE_SRT).format("webvtt").pipe();

    const chunks: Uint8Array[] = [];

    for await (const chunk of stream) {
      chunks.push(chunk);
    }

    const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const combined = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const vttContent = new TextDecoder().decode(combined);

    expect(vttContent).toContain("WEBVTT");
    expect(vttContent).toContain("Hello World");
    expect(vttContent).toContain("Test Subtitle");
  });
});
