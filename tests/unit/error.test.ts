import { test, expect, describe } from "bun:test";
import { FFmpegError } from "../../src/error";

describe("FFmpegError", () => {
  test("sets code, stderr, command and message", () => {
    const err = new FFmpegError(1, "some error output", ["ffmpeg", "-i", "test.mkv"]);

    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("FFmpegError");
    expect(err.message).toBe("FFmpeg exited with code 1");
    expect(err.code).toBe(1);
    expect(err.stderr).toBe("some error output");
    expect(err.command).toEqual(["ffmpeg", "-i", "test.mkv"]);
  });

  test("preserves non-zero exit codes", () => {
    const err = new FFmpegError(234, "", []);

    expect(err.code).toBe(234);
    expect(err.message).toBe("FFmpeg exited with code 234");
  });
});
