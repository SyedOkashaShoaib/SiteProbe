import type { CliArguments } from "./types.ts";

export function parseArgv(args: string[]): CliArguments {
    let input: string | undefined;
    let output: string | undefined;

    let i = 0;

    while (i < args.length) {
        const argument = args[i];

        if (argument === undefined) {
            break;
        }

        if (argument !== "--input" && argument !== "--output") {
            throw new Error(`Unknown argument: ${argument}`);
        }

        const value = args[i + 1];

        if (value === undefined || value.startsWith("--")) {
            throw new Error(`Missing value for ${argument}`);
        }

        if (argument === "--input") {
            if (input !== undefined) {
                throw new Error("Duplicate --input argument");
            }

            input = value;
        }

        if (argument === "--output") {
            if (output !== undefined) {
                throw new Error("Duplicate --output argument");
            }

            output = value;
        }

        i += 2;
    }

    if (input === undefined) {
        throw new Error("Missing required --input argument");
    }

    if (output === undefined) {
        throw new Error("Missing required --output argument");
    }

    return { input, output };
}