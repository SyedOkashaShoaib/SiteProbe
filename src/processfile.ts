import { createReadStream, createWriteStream } from "node:fs";
import * as readline from "node:readline/promises";
import { processProbeInput } from "./probe.js";
import { writeResult } from "./output.js";
import { finished } from "node:stream/promises";
export async function processFile(resultPath: string, inputPath: string, supportedProtocolSet: Set<string>) {
    let lineNumber = 0; //every time this function is called, linenumber is resset to zero. Therefore, for each file -> call this function -> lineNum === 0.
    //**
    // Creating a readable stream first. It reads files in chunks thus reducing load on the 
    // memory. You can attach event handlers as well on events like 'data'. YOu can also specify
    // chunk size in bytes among other things. */
    const fs = createReadStream(inputPath, {
        flags: 'r',
        encoding: 'utf-8'
    });
    //check the path before passing it as an arg to the function. 
    //**createReadStream creates ReadStream obj, and immediately returns it. It schedules the actual 
    // file opening for later. The obj is returned immediately. THerefore any file opening related errors
    // might not be catchable within the try/catch block. ReadStream obj is an event emitter, and emits
    // an error event when such an error occurs.  */
    const rl = readline.createInterface({
        input: fs,
        crlfDelay: Infinity // this handles both \r\n, and \n linebreaks cleanly. 
    }
    ); //this wraps the stream in a readline.Interface class. A readable stream delivers chunks 
    //and obv doesnt cut these chunks by where there line ends, rather each chunk size is deter
    //mined by the highWaterMark option in createReadStream constructor. The readline.Interface class 
    // gathers up chunks, and listens for the line break signal, and upon catching it it creates a single
    //line of the file.
    const ws = createWriteStream(resultPath, { flags: "w" });
    const writeStreamFailurePromise = new Promise<Error>(
        (resolve, _) => {
            ws.once("error", (error: Error) => {
                resolve(error);
            })
        });

    try {
        for await (const line of rl) {
            console.log("Inside the loop");
            lineNumber += 1;
            const siteUrl = line.trim()
            if (siteUrl.length !== 0) {
                const raceResult = await Promise.race([processProbeInput(siteUrl, lineNumber, supportedProtocolSet), writeStreamFailurePromise]);
                if (raceResult instanceof Error) {
                    throw raceResult; //temporary, only for debugging.
                }
                else {
                    await writeResult(ws, raceResult);
                }

            }
        }//**
        //for-await asks for a line -> iterator waits -> ReadStream produces chunks -> readline constructs a complete line
        //-> iterator.next() resolves -> loop body processes the line ->  for-await asks for another line
        //  */

        //**What if the file does not exist?
        // //  createReadStream returns a ReadStream -> for-await calls iterator.next() ->  Node attempts to open the file
        //  -> opening fails with ENOENT -> ReadStream emits "error" -> readline emits "error"
        // the pending iterator.next() promise rejects 
        // The rejected promise is then handled by the caller. 
        // Therefore no need for catch here. */
        ws.end();
        await finished(ws);
    }
    catch (error: unknown) {
        ws.destroy();
        //** Why are we destroying here? 
        // lets assume that ws does not throw any errors but processProbeInput does, in such case we would need to 
        // abort ws as well. Why not put it in finally block? How do you decide whether ws suceeded or failed? In the 
        // case of success ws is cleanup up automatically, whereas when it fails, it  must be destroyed manually.  
        // */
        throw error;
    }

    finally {
        if (rl) {
            rl.close();
        }
        if (fs) {
            fs.destroy();
        }
    }
}