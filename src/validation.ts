import type { UrlValidationResult } from "./types.ts";
export function validateUrl(siteUrl: string, supportedProtocolSet: Set<string>): UrlValidationResult {
    let url: URL;
    try {
        url = new URL(siteUrl);
    }
    catch {
        return { kind: "invalid_url", error: "malformed_url" };
    }
    if (!supportedProtocolSet.has(url.protocol)) {
        return { kind: "invalid_url", error: "unsupported_protocol" }; //URL constructor does not validate whether whether the given protocol is real or not.
    }
    return { url: url, kind: "valid_url" };

}