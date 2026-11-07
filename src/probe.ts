import type { ProbeResult } from "./types.ts";
import { validateUrl } from "./validation.ts";
export async function getFetchResult(url: URL, lineNumber: number, urlString: string): Promise<ProbeResult> {
    let response: Response;
    try {
        response = await fetch(url);
        // throw new Error("boom!");
    }
    catch {
        return {
            lineNumber: lineNumber,
            url: urlString, // i dont like this. ill refactor this later.
            kind: "network_failure",
            error: `fetch request failed due to network error`
        };
    }
    return {
        lineNumber: lineNumber,
        url: urlString,
        kind: "http",
        status: response.status
    };
}

export async function processProbeInput(siteUrl: string, lineNumber: number, supportedProtocolSet: Set<string>): Promise<ProbeResult> {
    const validationResult = validateUrl(siteUrl, supportedProtocolSet);
    if (validationResult.kind === 'valid_url') {
        const fetchResult = await getFetchResult(validationResult.url, lineNumber, siteUrl);
        return fetchResult;
    }
    else {
        return {
            lineNumber,
            url: siteUrl,
            kind: "invalid_url",
            error: validationResult.error
        };
    }
}