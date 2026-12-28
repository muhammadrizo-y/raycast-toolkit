import { spawn } from "node:child_process";

/**
 * Runs a picker command and resolves with its standard output. A non-zero
 * exit code is not rejected here: the Windows helper reports structured
 * failures on stdout, and callers parse that output before falling back to
 * the process error message.
 */
export function runFilePickerCommand(
  command: string,
  args: string[],
  options: { input?: string; label: string },
): Promise<string> {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      rejectPromise(
        new Error(`Could not start the ${options.label}: ${error.message}`, {
          cause: error,
        }),
      );
    });
    child.on("close", (exitCode) => {
      const output = stdout.trim();
      if (output !== "") {
        resolvePromise(output);
        return;
      }

      const detail =
        stderr.trim() ||
        `exited with code ${exitCode === null ? "unknown" : exitCode}`;
      rejectPromise(new Error(`The ${options.label} failed: ${detail}.`));
    });

    child.stdin.end(options.input ?? "");
  });
}
