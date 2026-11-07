import assert from "node:assert/strict";
import { test } from "node:test";
import http from "node:http";

test("local HTTP server returns controlled status codes", async () => {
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

        const okResponse = await fetch(`${baseUrl}/ok`);
        const notFoundResponse = await fetch(`${baseUrl}/not-found`);
        const serverErrorResponse = await fetch(`${baseUrl}/server-error`);

        assert.equal(okResponse.status, 200);
        assert.equal(okResponse.ok, true);

        assert.equal(notFoundResponse.status, 404);
        assert.equal(notFoundResponse.ok, false);

        assert.equal(serverErrorResponse.status, 500);
        assert.equal(serverErrorResponse.ok, false);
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