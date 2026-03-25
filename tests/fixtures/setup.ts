import { $ } from "bun";
import { existsSync, rmSync, mkdirSync } from "node:fs";

export const FIXTURES_DIR = `${import.meta.dir}/generated`;
export const SAMPLE_VIDEO = `${FIXTURES_DIR}/sample.mkv`;
export const SAMPLE_SRT = `${FIXTURES_DIR}/sample.srt`;

const SRT_CONTENT = `1
00:00:00,000 --> 00:00:00,500
Hello World

2
00:00:00,500 --> 00:00:01,000
Test Subtitle
`;

export const generateFixtures = async () => {
  if (existsSync(SAMPLE_VIDEO) && existsSync(SAMPLE_SRT)) {
    return;
  }

  if (!existsSync(FIXTURES_DIR)) {
    mkdirSync(FIXTURES_DIR, { recursive: true });
  }

  await $`ffmpeg -y -f lavfi -i testsrc=duration=1:size=320x240:rate=30 -f lavfi -i sine=frequency=440:duration=1 -c:v libx264 -preset ultrafast -c:a aac -shortest ${SAMPLE_VIDEO}`.quiet();

  await Bun.write(SAMPLE_SRT, SRT_CONTENT);
};

export const cleanupFixtures = () => {
  if (existsSync(FIXTURES_DIR)) {
    rmSync(FIXTURES_DIR, { recursive: true, force: true });
  }
};
