export class FFmpegError extends Error {
  readonly code: number;
  readonly stderr: string;
  readonly command: string[];

  constructor(code: number, stderr: string, command: string[]) {
    super(`FFmpeg exited with code ${code}`);
    this.name = "FFmpegError";
    this.code = code;
    this.stderr = stderr;
    this.command = command;
  }
}
