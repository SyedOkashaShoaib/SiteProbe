
import assert from "node:assert/strict";
import { test } from "node:test";
import http from "node:http";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { processFile } from "../src/processfile.ts";
//i didnt write this 
test("processFile respects bounded concurrency and writes every result", async () => {
    let activeRequests = 0;
    let peakConcurrency = 0;
    let totalRequests = 0;

    // Local HTTP server with artificial response delays.
    const server = http.createServer((req, res) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const delayMs = Number(url.searchParams.get("delay"));

        activeRequests++;
        totalRequests++;

        peakConcurrency = Math.max(
            peakConcurrency,
            activeRequests
        );

        setTimeout(() => {
            activeRequests--;

            res.statusCode = 200;
            res.end("OK");
        }, delayMs);
    });

    await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
    });

    const tempDir = await mkdtemp(
        join(tmpdir(), "siteprobe-concurrency-")
    );

    try {
        const address = server.address();

        if (address === null || typeof address === "string") {
            throw new Error("Cannot determine server port");
        }

        const baseUrl = `http://127.0.0.1:${address.port}`;

        // Six valid URLs, plus two blank lines.
        const inputLines = [
            `${baseUrl}/?delay=350`,
            `${baseUrl}/?delay=180`,
            "",
            `${baseUrl}/?delay=250`,
            `${baseUrl}/?delay=120`,
            "  ",
            `${baseUrl}/?delay=220`,
            `${baseUrl}/?delay=100`
        ];

        const inputPath = join(tempDir, "urls.txt");
        const outputPath = join(tempDir, "results.ndjson");

        await writeFile(
            inputPath,
            inputLines.join("\n"),
            "utf8"
        );

        const supportedProtocols = new Set([
            "http:",
            "https:"
        ]);

        // Run the real SiteProbe processing function.
        await processFile(
            outputPath,
            inputPath,
            supportedProtocols
        );

        const output = await readFile(outputPath, "utf8");

        const results = output
            .trim()
            .split("\n")
            .map(line => JSON.parse(line));

        // 1. Every nonblank URL produces exactly one result.
        assert.equal(results.length, 6);

        // 2. Every output lineNumber corresponds to its input.
        // Sorting is only for the assertion, NOT for SiteProbe output.
        const expected = inputLines
            .map((line, index) => ({
                lineNumber: index + 1,
                url: line.trim()
            }))
            .filter(item => item.url.length > 0)
            .map(item => ({
                ...item,
                kind: "http",
                status: 200
            }));

        const sortedResults = [...results].sort(
            (a, b) => a.lineNumber - b.lineNumber
        );

        assert.deepEqual(sortedResults, expected);

        // 3. Every request reached the server.
        assert.equal(totalRequests, 6);

        // 4. Concurrency never exceeded the configured bound.
        assert.ok(
            peakConcurrency <= 3,
            `Expected at most 3 concurrent requests, got ${peakConcurrency}`
        );

        // 5. Confirm we actually achieved concurrency.
        assert.equal(
            peakConcurrency,
            3,
            "Expected SiteProbe to utilize all 3 slots"
        );

        // 6. No outstanding server requests remain.
        assert.equal(activeRequests, 0);

        console.log("Concurrency test passed!");
        console.log("Total requests:", totalRequests);
        console.log("Peak concurrency:", peakConcurrency);
        console.log("Output records:", results.length);
    }
    finally {
        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });

        await rm(tempDir, {
            recursive: true,
            force: true
        });
    }
});
