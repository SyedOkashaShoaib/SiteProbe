import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArgv } from "../src/cli.ts";


test("parses the arguments array, and outputs input, and output paths", () => {
    assert.deepEqual(parseArgv(["--input", "file.txt", "--output", ".\\result\\results.ndjson"]),
        { input: 'file.txt', output: '.\\result\\results.ndjson' });
});
//**
// deepEqual compares primitives with loose equality (==). For strict equality checks,
// we must either use deepStrictEqula, or import strict mode(like i have done). */
test("Parses argument array which is missing the output path, and rejects", () => {
    assert.throws(() => parseArgv(["--input", "file.txt", "--output"]), /Missing value for --output/);
});


test("Argument array is missing --output and its corresponding path, rejects", () => {
    assert.throws(() => parseArgv(["--input", "file.txt",]), /Missing required --output argument/);
});

test("Argument array is missing --input and its corresponding path, rejects", () => {
    assert.throws(() => parseArgv(["--output", "file.txt",]), /Missing required --input argument/);
});

test("Argument array is missing both input and output paths with only the commands passed, rejects", () => {
    assert.throws(() => parseArgv(["--input", "--output",]), /Missing value for --input/);
});

test("Duplicate input arg, rejects", () => {
    assert.throws(() => parseArgv(["--input","file.txt", "--input", "file.txt"]), /Duplicate --input argument/);
});

test("unkown arg passed in the arg array, rejects", () => {
    assert.throws(() => parseArgv(["--input","file.txt", "--output", "file.txt", "--foo", "random"]), /Unknown argument: --foo/);
});