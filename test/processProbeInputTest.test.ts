import assert from "node:assert/strict";
import { test } from "node:test";
import http from "node:http";

import { processProbeInput } from "../src/probe.ts";

test("processProbeInput classifies HTTP responses correctly", async () => {
    const server = http.createServer((req, res) => {
        const requestUrl = new URL(
            req.url ?? "/",
            `http://${req.headers.host ?? "localhost"}`
        );

        const pathname = requestUrl.pathname.toLowerCase();

        if (req.method !== "GET") {
            res.statusCode = 405;
            res.end();
            return;
        }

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

    try {
        const address = server.address();

        if (address === null || typeof address === "string") {
            throw new Error("Could not determine test server port");
        }

        const baseUrl = `http://127.0.0.1:${address.port}`;
        const supportedProtocols = new Set(["http:", "https:"]);

        const okResult = await processProbeInput(
            `${baseUrl}/ok`,
            1,
            supportedProtocols
        );

        const notFoundResult = await processProbeInput(
            `${baseUrl}/not-found`,
            2,
            supportedProtocols
        );

        const serverErrorResult = await processProbeInput(
            `${baseUrl}/server-error`,
            3,
            supportedProtocols
        );

        assert.deepEqual(okResult, {
            lineNumber: 1,
            url: `${baseUrl}/ok`,
            kind: "http",
            status: 200
        });

        assert.deepEqual(notFoundResult, {
            lineNumber: 2,
            url: `${baseUrl}/not-found`,
            kind: "http",
            status: 404
        });

        assert.deepEqual(serverErrorResult, {
            lineNumber: 3,
            url: `${baseUrl}/server-error`,
            kind: "http",
            status: 500
        });
    }
    finally {
        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });
    }
});

test("processProbeInput returns invalid_url for malformed input", async () => {
    const supportedProtocols = new Set(["http:", "https:"]);

    const result = await processProbeInput(
        "not-a-url",
        4,
        supportedProtocols
    );

    assert.deepEqual(result, {
        lineNumber: 4,
        url: "not-a-url",
        kind: "invalid_url",
        error: "malformed_url"
    });
});

//written by gpt. 