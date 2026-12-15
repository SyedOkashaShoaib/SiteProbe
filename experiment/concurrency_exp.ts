type completedrequests = { index: number, value: string };
let activeJobs = 0;
let peakConcurrency = 0;
function simulateRequest(name: string, duration: number, index: number): Promise<completedrequests> {
    activeJobs++;

    if (activeJobs > peakConcurrency) peakConcurrency = activeJobs;
    console.log("Peak Concurrency: ", peakConcurrency);
    const request = new Promise<completedrequests>((resolve, _) => {
        setTimeout(() => {
            activeJobs--;
            resolve({ index, value: name });
        }, duration)
    });
    return request;
}

async function scheduleJobs() {
    const bound = 3;
    const jobs = [
        { name: "A", duration: 1000 },
        { name: "B", duration: 1000 },
        { name: "C", duration: 2000 },
        { name: "D", duration: 4000 },
        { name: "E", duration: 5000 },
        { name: "F", duration: 500 },
        { name: "G", duration: 1000 },
    ];
    const inFlightJobs = new Map<number, Promise<completedrequests>>();  //<keytype, valuetype>
    let nextJob = 0;
    while (nextJob < jobs.length || inFlightJobs.size > 0) {
        console.log("Active Jobs", activeJobs);
        while (inFlightJobs.size < bound && nextJob < jobs.length) {
            const req: Promise<completedrequests> = simulateRequest(jobs[nextJob].name, jobs[nextJob].duration, nextJob);
            inFlightJobs.set(nextJob, req);
            console.log(`Adding ${jobs[nextJob].name}`);
            nextJob++;
            console.log("Value of next job: ", nextJob);

        }
        console.log(`Outisde the inner loop. Nextjob: ${nextJob} Inflight: ${inFlightJobs.size}`)
        const result = await Promise.race(inFlightJobs.values());
        console.log("Result", result);
        inFlightJobs.delete(result['index']);
        console.log("Deleted", result.value, " from inflight jobs.\n Inflight jobs now:", inFlightJobs, " . Size of inflight = ", inFlightJobs.size);

    }
    console.log("Active Jobs", activeJobs);
    console.log("Peak concurrency: ", peakConcurrency);
}

scheduleJobs();
