import { WriteStream } from "node:fs";
import type { ProbeResult } from "./types.ts";
import { once } from "node:events";

export async function writeResult(ws: WriteStream, result: ProbeResult): Promise<void> {
    //convert proberesult into an ndjson appropirate input: 
    const resultJson = JSON.stringify(result) + '\n';
    if (!ws.write(resultJson)) {
        await once(ws, "drain");
        //**This involves the important concept of Backpressure. 
        // producer -> queue -> consumer. 
        // If the producer is way faster at pumping data, than the consumer's ability to consume it, the 
        // queue bloats, and buffered memory can grow excessively. The solution is consumer signaling the producer to slow down, or 
        // stop. THis signal is known as backpressuring. Here ws.write() tells us whether the queue has more more space 
        // to take more chunks. If it does not, then we wait for the queue to drain.  */
    }
    //**ws.write working -> hands off the chunk to the stream and returns right away. That chunk is queued and 
    // then the stream decides whether to write it by comparing the chunk size to highWatermark value. If 
    // internal buffer size <= highwatermark, then return write() returns true. Otherwise it returns false, in which case we have 
    // to wait until the drain event is fired. Drain event is fired when write()returns false.  */

}