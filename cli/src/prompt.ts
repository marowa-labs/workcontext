import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";
export interface PromptReader {
  ask(label: string, required?: boolean): Promise<string>;
  close(): void;
}

export function createPromptReader(): PromptReader {
  const prompt = createInterface({
    input: stdin,
    output: stdout,
    crlfDelay: Infinity,
  });
  const bufferedLines: string[] = [];
  const waitingReaders: Array<{
    resolve: (line: string) => void;
    reject: (error: Error) => void;
  }> = [];
  let isClosed = false;

  prompt.on("line", (line) => {
    const waitingReader = waitingReaders.shift();
    if (waitingReader) {
      waitingReader.resolve(line);
    } else {
      bufferedLines.push(line);
    }
  });
  prompt.on("close", () => {
    isClosed = true;
    for (const waitingReader of waitingReaders.splice(0)) {
      waitingReader.reject(
        new Error("Input closed before the handoff questions were complete."),
      );
    }
  });

  return {
    async ask(label, required = false) {
      for (;;) {
        stdout.write(`${label}${required ? " (required)" : " (optional)"}\n> `);
        const answer = await new Promise<string>((resolve, reject) => {
          const bufferedLine = bufferedLines.shift();
          if (bufferedLine !== undefined) {
            resolve(bufferedLine);
          } else if (isClosed) {
            reject(
              new Error(
                "Input closed before the handoff questions were complete.",
              ),
            );
          } else {
            waitingReaders.push({ resolve, reject });
          }
        });
        const trimmedAnswer = answer.trim();
        if (trimmedAnswer || !required) {
          return trimmedAnswer;
        }
        console.error(
          "Please provide a short answer, or press Ctrl+C to cancel.",
        );
      }
    },
    close() {
      prompt.close();
    },
  };
}
