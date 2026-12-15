export type ProbeResult = {
    lineNumber: number,
    url: string,
    kind: "http",
    status: number,
} | {
    lineNumber: number,
    url: string,
    kind: "invalid_url",
    error: string
} | {
    lineNumber: number,
    url: string,
    kind: "network_failure",
    error: string
};
/** ProbeResult here is a discriminated union with "kind" being the discriminant property =>  tsc uses it in narrowing. For example if kind === 'http'
 * then tsc knows that a "status" property exists. discriminated union's values are lower-cased by convention, but this
 * is not necessary, its just a good habit. 
 */
export type UrlValidationResult = {
    url: URL,
    kind: "valid_url"
} | {
    kind: "invalid_url",
    error: "malformed_url" | "unsupported_protocol"
};

export type CliArguments = { 
    input: string,
    output: string
}