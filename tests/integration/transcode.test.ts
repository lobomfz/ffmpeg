import { test, expect, describe, afterEach } from "bun:test";
import { existsSync, unlinkSync } from "node:fs";
import { FFmpegBuilder } from "../../src/builder";
import { FIXTURES_DIR, SAMPLE_VIDEO } from "../fixtures/setup";

const OUTPUT_FILE = `${FIXTURES_DIR}/output.mp4`;

describe("FFmpegBuilder.run()", () => {
  afterEach(() => {
    if (existsSync(OUTPUT_FILE)) {
      unlinkSync(OUTPUT_FILE);
    }
  });

  test("transcodes video file and creates output", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .input(SAMPLE_VIDEO)
      .codec("v", "libx264")
      .preset("ultrafast")
      .codec("a", "aac")
      .output(OUTPUT_FILE)
      .run();

    expect(existsSync(OUTPUT_FILE)).toBe(true);
  });

  test("copies streams without re-encoding", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .input(SAMPLE_VIDEO)
      .codec("v", "copy")
      .codec("a", "copy")
      .output(OUTPUT_FILE)
      .run();

    expect(existsSync(OUTPUT_FILE)).toBe(true);
  });

  test("extracts video segment with seek and duration", async () => {
    await new FFmpegBuilder({ overwrite: true })
      .seek(0)
      .input(SAMPLE_VIDEO)
      .duration(0.5)
      .codec("v", "copy")
      .codec("a", "copy")
      .output(OUTPUT_FILE)
      .run();

    expect(existsSync(OUTPUT_FILE)).toBe(true);

    const probeResult = await new FFmpegBuilder().input(OUTPUT_FILE).probe();

    expect(probeResult.format.duration).toBeLessThanOrEqual(1);
  });

  test("throws FFmpegError on invalid input", async () => {
    await expect(() =>
      new FFmpegBuilder({ overwrite: true })
        .input("/nonexistent/file.mkv")
        .codec("v", "copy")
        .output(OUTPUT_FILE)
        .run(),
    ).toThrow();
  });
});
