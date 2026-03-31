import { test, expect, describe } from 'bun:test'

import { FFmpegBuilder } from '../../src/builder'

describe('FFmpegBuilder.toArgs()', () => {
  test('basic transcode: input → codec → output', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .codec('v', 'libx264')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-c:v',
      'libx264',
      '/output/video.mp4',
    ])
  })

  test('HLS segment: seek → input → duration → codec → format', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .seek(50)
      .input('/tracks/video.mkv')
      .duration(10)
      .codec('v', 'copy')
      .format('mpegts')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-ss',
      '50',
      '-i',
      '/tracks/video.mkv',
      '-t',
      '10',
      '-c:v',
      'copy',
      '-f',
      'mpegts',
    ])
  })

  test('audio with bitrate', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/audio.flac')
      .codec('a', 'aac')
      .bitrate('a', { value: 192, unit: 'k' })
      .output('/output/audio.m4a')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/audio.flac',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '/output/audio.m4a',
    ])
  })

  test('subtitle conversion', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/subs.srt')
      .codec('s', 'webvtt')
      .format('webvtt')
      .output('/output/subs.vtt')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/subs.srt',
      '-c:s',
      'webvtt',
      '-f',
      'webvtt',
      '/output/subs.vtt',
    ])
  })

  test('raw escape hatches: rawInput and raw', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .rawInput('-re')
      .input('/media/stream.ts')
      .raw('-bsf:v', 'h264_mp4toannexb')
      .output('/output/stream.ts')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-re',
      '-i',
      '/media/stream.ts',
      '-bsf:v',
      'h264_mp4toannexb',
      '/output/stream.ts',
    ])
  })

  test('preset typed: ultrafast', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .codec('v', 'libx264')
      .preset('ultrafast')
      .crf(23)
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-crf',
      '23',
      '/output/video.mp4',
    ])
  })

  test('without overwrite flag', () => {
    const args = new FFmpegBuilder()
      .input('/media/video.mkv')
      .codec('v', 'copy')
      .output('/output/video.mkv')
      .toArgs()

    expect(args).toEqual([
      '-i',
      '/media/video.mkv',
      '-c:v',
      'copy',
      '/output/video.mkv',
    ])
  })

  test('map stream selection', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/movie.mkv')
      .map('0:0')
      .codec('v', 'copy')
      .output('/tracks/video.mkv')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/movie.mkv',
      '-map',
      '0:0',
      '-c:v',
      'copy',
      '/tracks/video.mkv',
    ])
  })

  test('immutability: each method returns new instance', () => {
    const ffmpeg = new FFmpegBuilder({ overwrite: true })
    const withInput = ffmpeg.input('/media/video.mkv')
    const withCodec = withInput.codec('v', 'copy')

    expect(ffmpeg.toArgs()).toEqual(['-y'])
    expect(withInput.toArgs()).toEqual(['-y', '-i', '/media/video.mkv'])
    expect(withCodec.toArgs()).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-c:v',
      'copy',
    ])
  })

  test("hwaccel('none') omits hwaccel flag", () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('none')
      .input('/media/video.mkv')
      .codec('v', 'copy')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-c:v',
      'copy',
      '/output/video.mp4',
    ])
  })

  test("hwaccel('vaapi') emits -hwaccel flag", () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .input('/media/video.mkv')
      .codec('v', 'h264_vaapi')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-hwaccel',
      'vaapi',
      '-i',
      '/media/video.mkv',
      '-vf',
      'format=nv12,hwupload',
      '-c:v',
      'h264_vaapi',
      '/output/video.mp4',
    ])
  })

  test('vaapiDevice emits -vaapi_device flag', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .vaapiDevice('/dev/dri/renderD128')
      .input('/media/video.mkv')
      .codec('v', 'h264_vaapi')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-hwaccel',
      'vaapi',
      '-vaapi_device',
      '/dev/dri/renderD128',
      '-i',
      '/media/video.mkv',
      '-vf',
      'format=nv12,hwupload',
      '-c:v',
      'h264_vaapi',
      '/output/video.mp4',
    ])
  })

  test('single filter emits -vf', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .filter('scale=1280:720')
      .codec('v', 'libx264')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-vf',
      'scale=1280:720',
      '-c:v',
      'libx264',
      '/output/video.mp4',
    ])
  })

  test('multiple filters joined with comma', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .filter('scale=1280:720')
      .filter('fps=30')
      .codec('v', 'libx264')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-vf',
      'scale=1280:720,fps=30',
      '-c:v',
      'libx264',
      '/output/video.mp4',
    ])
  })

  test('multiple inputs', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .input('/media/audio.aac')
      .map('0:v')
      .map('1:a')
      .codec('v', 'copy')
      .codec('a', 'copy')
      .output('/output/combined.mkv')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-i',
      '/media/audio.aac',
      '-map',
      '0:v',
      '-map',
      '1:a',
      '-c:v',
      'copy',
      '-c:a',
      'copy',
      '/output/combined.mkv',
    ])
  })

  test('bitrate with M unit', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .codec('v', 'libx264')
      .bitrate('v', { value: 5, unit: 'M' })
      .output('/output/video.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-i',
      '/media/video.mkv',
      '-c:v',
      'libx264',
      '-b:v',
      '5M',
      '/output/video.mp4',
    ])
  })

  test('no output omits output path', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .codec('v', 'copy')
      .toArgs()

    expect(args).toEqual(['-y', '-i', '/media/video.mkv', '-c:v', 'copy'])
  })

  test('HLS segment with copyts: seek → input → copyts → to → codec → format', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .seek(30)
      .input('/tracks/video.mkv')
      .raw('-copyts')
      .to(36)
      .codec('v', 'copy')
      .format('mpegts')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-ss',
      '30',
      '-i',
      '/tracks/video.mkv',
      '-copyts',
      '-to',
      '36',
      '-c:v',
      'copy',
      '-f',
      'mpegts',
    ])
  })

  test('input-specific pre-options reset after input()', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .seek(10)
      .input('/media/first.mkv')
      .input('/media/second.mkv')
      .codec('v', 'copy')
      .output('/output/out.mp4')
      .toArgs()

    expect(args).toEqual([
      '-y',
      '-ss',
      '10',
      '-i',
      '/media/first.mkv',
      '-i',
      '/media/second.mkv',
      '-c:v',
      'copy',
      '/output/out.mp4',
    ])
  })
})

describe('VAAPI auto-filter injection', () => {
  test('VAAPI hwaccel + h264_vaapi → auto-injects format=nv12,hwupload', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .vaapiDevice('/dev/dri/renderD128')
      .input('/media/video.mkv')
      .codec('v', 'h264_vaapi')
      .output('/output/video.mp4')
      .toArgs()

    const vfIdx = args.indexOf('-vf')

    expect(vfIdx).toBeGreaterThan(-1)
    expect(args[vfIdx + 1]).toBe('format=nv12,hwupload')
  })

  test('VAAPI hwaccel + hevc_vaapi → auto-injects format=nv12,hwupload', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .vaapiDevice('/dev/dri/renderD128')
      .input('/media/video.mkv')
      .codec('v', 'hevc_vaapi')
      .output('/output/video.mp4')
      .toArgs()

    const vfIdx = args.indexOf('-vf')

    expect(vfIdx).toBeGreaterThan(-1)
    expect(args[vfIdx + 1]).toBe('format=nv12,hwupload')
  })

  test('VAAPI hwaccel + copy → no filter injected', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .vaapiDevice('/dev/dri/renderD128')
      .input('/media/video.mkv')
      .codec('v', 'copy')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).not.toContain('-vf')
  })

  test('no hwaccel + libx264 → no filter injected', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .input('/media/video.mkv')
      .codec('v', 'libx264')
      .output('/output/video.mp4')
      .toArgs()

    expect(args).not.toContain('-vf')
  })

  test('VAAPI + hardware encoder + user filter → auto-filter prepended before user filter', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .vaapiDevice('/dev/dri/renderD128')
      .input('/media/video.mkv')
      .filter('scale_vaapi=1920:-2')
      .codec('v', 'h264_vaapi')
      .output('/output/video.mp4')
      .toArgs()

    const vfIdx = args.indexOf('-vf')

    expect(args[vfIdx + 1]).toBe('format=nv12,hwupload,scale_vaapi=1920:-2')
  })

  test('VAAPI + hardware encoder + user already specified hwupload → no duplicate', () => {
    const args = new FFmpegBuilder({ overwrite: true })
      .hwaccel('vaapi')
      .vaapiDevice('/dev/dri/renderD128')
      .input('/media/video.mkv')
      .filter('format=nv12,hwupload')
      .codec('v', 'h264_vaapi')
      .output('/output/video.mp4')
      .toArgs()

    const vfIdx = args.indexOf('-vf')

    expect(args[vfIdx + 1]).toBe('format=nv12,hwupload')
  })
})

describe('FFmpegBuilder binary resolution', () => {
  test('run() throws when ffmpeg not found', async () => {
    await expect(
      new FFmpegBuilder({ ffmpegPath: '__nonexistent_ffmpeg__' })
        .input('/media/video.mkv')
        .codec('v', 'copy')
        .output('/output/video.mp4')
        .run()
    ).rejects.toThrow('ffmpeg not found: __nonexistent_ffmpeg__')
  })

  test('pipe() throws when ffmpeg not found', () => {
    expect(() =>
      new FFmpegBuilder({ ffmpegPath: '__nonexistent_ffmpeg__' })
        .input('/media/video.mkv')
        .codec('v', 'copy')
        .format('mpegts')
        .pipe()
    ).toThrow('ffmpeg not found: __nonexistent_ffmpeg__')
  })

  test('probe() throws when ffprobe not found', async () => {
    await expect(
      new FFmpegBuilder({ ffprobePath: '__nonexistent_ffprobe__' })
        .input('/media/video.mkv')
        .probe()
    ).rejects.toThrow('ffprobe not found: __nonexistent_ffprobe__')
  })

  test('probe() throws when no input specified', async () => {
    await expect(new FFmpegBuilder().probe()).rejects.toThrow(
      'No input specified for probe'
    )
  })
})
