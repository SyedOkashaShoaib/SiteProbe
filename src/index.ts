import { processFile } from "./processfile.ts";
import { parseArgv } from "./cli.ts";


try {
    const filePaths = parseArgv(process.argv.splice(2));
    const allowedProtocolSet = new Set(['http:', 'https:']);
    await processFile(
        filePaths.output,
        filePaths.input,
        allowedProtocolSet
    );

}
catch (error: unknown) {
    if (error instanceof Error)
        console.error("Top scope: ", error.message); //clean this up
}



