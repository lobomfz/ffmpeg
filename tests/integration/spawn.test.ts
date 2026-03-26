import { describe, test, expect, afterAll } from "bun:test";
import { mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

import { FFmpegBuilder } from "../../src/builder";

const tmpDir = await mkdtemp(join(tmpdir(), "ffmpeg-spawn-"));

afterAll(async () => {
  await rm(tmpDir, { recursive: true });
});

describe("FFmpegBuilder.spawn()", () => {
  test("starts FFmpeg in background and writes output", async () => {
    const outFile = join(tmpDir, "output.mp4");

    const handle = new FFmpegBuilder({ overwrite: true })
      .rawInput("-f", "lavfi")
      .input("color=c=black:s=160x120:d=1:r=24")
      .codec("v", "libx264")
      .preset("ultrafast")
      .output(outFile)
      .spawn();

    await handle.exited;

    expect(await Bun.file(outFile).exists()).toBe(true);
    expect(Bun.file(outFile).size).toBeGreaterThan(0);
  });

  test("kill terminates the running process", async () => {
    const outFile = join(tmpDir, "long.mp4");

    const handle = new FFmpegBuilder({ overwrite: true })
      .rawInput("-f", "lavfi")
      .input("color=c=black:s=160x120:d=999:r=24")
      .codec("v", "libx264")
      .preset("ultrafast")
      .output(outFile)
      .spawn();

    handle.kill();

    await handle.exited;
  });

  test("exited resolves when process finishes naturally", async () => {
    const outFile = join(tmpDir, "short.mp4");

    const handle = new FFmpegBuilder({ overwrite: true })
      .rawInput("-f", "lavfi")
      .input("color=c=black:s=160x120:d=0.5:r=24")
      .codec("v", "libx264")
      .preset("ultrafast")
      .output(outFile)
      .spawn();

    await handle.exited;
  });

  test("throws when ffmpeg not found", () => {
    expect(() =>
      new FFmpegBuilder({ ffmpegPath: "__nonexistent__" })
        .rawInput("-f", "lavfi")
        .input("color=c=black:s=160x120:d=1:r=24")
        .spawn(),
    ).toThrow("ffmpeg not found: __nonexistent__");
  });
});
