import { createReadStream } from "node:fs";
import * as readline from "node:readline/promises";
type ProbeResult = {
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
 * then tsc knows that a status property exists. discriminated union's values are lower-cased by convention, but this
 * is not necessary, its just a good habit. 
 */
type UrlValidationResult = {
    url: URL,
    kind: "valid_url"
} | {
    kind: "invalid_url",
    error: "malformed_url" | "unsupported_protocol"
};
function validateUrl(siteUrl: string, supportedProtocolSet: Set<string>): UrlValidationResult {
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


// What arguments does the function need? It definitely needs the validated URL, but where will lineNumber come from?
// What should its return type be, considering an async function doesn't directly return ProbeResult?
// In the catch branch, how will you produce a "network_failure" result while preserving the original URL and line number?

//*
// Assuming that this is the flow: 
// read one line from url.txt => validate url => run fetch() and submit its result, the function 
// responsible for running fetch should not be concerned with how linNumber was derived. If it must 
// also return a proberesult obj, it must be supplied with the linNumber as an argument.  */


async function getFetchResult(url: URL, lineNumber: number, urlString: string): Promise<ProbeResult> {
    let response: Response;
    try {
        response = await fetch(url);
    }
    catch (error: unknown) {
        return {
            lineNumber: lineNumber,
            url: urlString, // i dont like this. ill refactor this later.
            kind: "network_failure",
            error: `fetch request failed due to network error`
        };
    }
    return {
        lineNumber: lineNumber,
        url: url.href,
        kind: "http",
        status: response.status
    };
}

async function processProbeInput(siteUrl: string, lineNumber: number, supportedProtocolSet: Set<string>): Promise<void> {
    //do we need a try catch block here? The functions that are being called handle their errors internally.
    //String.prototype.trim only throws an error when the dataype is not string, which here, is not possible.   
    const urlString = siteUrl.trim();
    const isValidUrl = validateUrl(urlString, supportedProtocolSet);
    if (isValidUrl.kind === 'valid_url') {
        const fetchResult = await getFetchResult(isValidUrl.url, lineNumber, urlString);
        //fetchResult contains the ProbeResult obj. We can simply write it into the ndjson flie.
    }
    else {
        //write to the ndjson file, that the url is invalid.
    }



}




async function processFile(path: string, supportedProtocolSet: Set<string>) {
    let rl: readline.Interface | undefined;
    let lineNumber = 0; //every time this function is called, linenumber is resset to zero. Therefore, for each file -> call this function -> lineNum === 0.
    //**
    // Creating a readable stream first. It reads files in chunks thus reducing load on the 
    // memory. You can attach event handlers as well on events like 'data'. YOu can also specify
    // chunk size in bytes among other things. */
    const fs = createReadStream(path, {
        flags: 'r',
        encoding: 'utf-8'
    }); //check the path before passing it as an arg to the function. 
    //**createReadStream creates ReadStream obj, and immediately returns it. It schedules the actual 
    // file opening for later. The obj is returned immediately. THerefore any file opening related errors
    // might not be catchable within the try/catch block. ReadStream obj is an event emitter, and emits
    // an error event when such an error occurs.  */


    rl = readline.createInterface({
        input: fs,
        crlfDelay: Infinity // this handles both \r\n, and \n linebreaks cleanly. 
    }
    ); //this wraps the stream in a readline.Interface class. A readable stream delivers chunks 
    //and obv doesnt cut these chunks by where there line ends, rather each chunk size is deter
    //mined by the highWaterMark option in createReadStream constructor. The readline.Interface class 
    // gathers up chunks, and listens for the line break signal, and upon catching it it creates a single
    //line of the file.
    // rl.on('error', (error: NodeJS.ErrnoException) => {
    //     console.error("An error occured while opening the attached file. Terminating the application...");
    //     throw error;
    // }); //**the error emitted by the readstream obj is reemitted by readline.Interface. */
    try {
        for await (const line of rl) {
            lineNumber += 1;
            await processProbeInput(line, lineNumber, supportedProtocolSet);

        } //for await.. of calls on an async interator, that returns a promise.
    }
    finally {
        if (rl) {
            rl.close();
        }
    }
}
await processFile('', new Set());
//*Getting the name, and path of the file. In siteProbe, the file name is not set, the user provides a txt file
// with an arbitrary name. The program should not expect a file to prexist in a certain directory,
// with a predetermined name, rather i need to  write logic for the program starts -> prompts the user for the file -> process the file ->
// probe each url.  */