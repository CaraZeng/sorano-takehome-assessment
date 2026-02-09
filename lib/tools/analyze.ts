import { tool } from "ai";
import { z } from "zod";
import { spawnSync } from "child_process";

export const analyzeTool = tool({
  description:
    "Execute Python code for data analysis, calculations, or processing. The LLM writes Python code, and this tool runs it and returns the output.",
  parameters: z.object({
    code: z
      .string()
      .describe(
        "Python code to execute. The code should be complete and self-contained."
      ),
  }),
  execute: async ({ code }) => {
    try {
      // Execute Python code with a timeout
      const result = spawnSync("python3", ["-c", code], {
        encoding: "utf-8",
        timeout: 10000, // 10 second timeout
        maxBuffer: 1024 * 1024, // 1MB max output
      });

      // Check if the process timed out
      if (result.error) {
        if ((result.error as any).code === "ETIMEDOUT") {
          return {
            error: "Code execution timed out (exceeded 10 seconds)",
            exitCode: -1,
          };
        }
        // Handle other errors (e.g., Python not found)
        return {
          error: `Execution error: ${result.error.message}`,
          exitCode: -1,
        };
      }

      // Return the results
      return {
        success: result.status === 0,
        stdout: result.stdout || "",
        stderr: result.stderr || "",
        exitCode: result.status || 0,
      };
    } catch (error) {
      // Handle unexpected errors
      if (error instanceof Error) {
        return {
          error: `Failed to execute code: ${error.message}`,
          exitCode: -1,
        };
      }
      return {
        error: "Unknown error occurred during code execution",
        exitCode: -1,
      };
    }
  },
});