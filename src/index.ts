
import { processFile } from "./processfile.js";




try {
    await processFile("D:\\work\\siteprobe\\results\\results.ndjson", "D:\\work\\siteprobe\\file.txt", new Set(['http:', 'https:'])); //add result path later

}
catch (error: unknown) {
    if (error instanceof Error)
        console.error("Top scope: ", error.message); //stress test error propagation for incorrect paths later on. 
}



