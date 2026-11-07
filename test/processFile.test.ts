import assert from "node:assert/strict";
import { test } from "node:test";
import http from "node:http";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { processFile } from "../src/processfile.ts";

test("processFile reads URLs and writes correct NDJSON results", async () => {
    const server = http.createServer((req, res) => {
        const requestUrl = new URL(
            req.url ?? "/",
            `http://${req.headers.host ?? "localhost"}`
        );

        const pathname = requestUrl.pathname.toLowerCase();

        if (pathname === "/ok") {
            res.statusCode = 200;
            res.end();
            return;
        }

        if (pathname === "/not-found") {
            res.statusCode = 404;
            res.end();
            return;
        }

        if (pathname === "/server-error") {
            res.statusCode = 500;
            res.end();
            return;
        }

        res.statusCode = 404;
        res.end();
    });

    await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
    });

    const tempDirectory = await mkdtemp(
        join(tmpdir(), "siteprobe-test-")
    );

    try {
        const address = server.address();

        if (address === null || typeof address === "string") {
            throw new Error("Could not determine test server port");
        }

        const baseUrl = `http://127.0.0.1:${address.port}`;

        const inputPath = join(tempDirectory, "input.txt");
        const outputPath = join(tempDirectory, "output.ndjson");

        const input = [
            `${baseUrl}/ok`,
            `${baseUrl}/not-found`,
            `${baseUrl}/server-error`,
            "not-a-url"
        ].join("\n");

        await writeFile(inputPath, input, "utf-8");

        const supportedProtocols = new Set(["http:", "https:"]);

        await processFile(
            outputPath,
            inputPath,
            supportedProtocols
        );

        const output = await readFile(outputPath, "utf-8");

        const results = output
            .trim()
            .split("\n")
            .map((line) => JSON.parse(line));

        assert.deepEqual(results, [
            {
                lineNumber: 1,
                url: `${baseUrl}/ok`,
                kind: "http",
                status: 200
            },
            {
                lineNumber: 2,
                url: `${baseUrl}/not-found`,
                kind: "http",
                status: 404
            },
            {
                lineNumber: 3,
                url: `${baseUrl}/server-error`,
                kind: "http",
                status: 500
            },
            {
                lineNumber: 4,
                url: "not-a-url",
                kind: "invalid_url",
                error: "malformed_url"
            }
        ]);
    }
    finally {
        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });

        await rm(tempDirectory, {
            recursive: true,
            force: true
        });
    }
});

//written by gpt 