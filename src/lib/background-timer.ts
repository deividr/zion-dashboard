const pending = new Map<number, () => void>();
let nextId = 0;
let worker: Worker | null | undefined;

// Chrome throttles timers of hidden tabs to about once a minute; a worker's timers are not.
function timerWorker(): Worker | null {
    if (worker !== undefined) return worker;
    try {
        const source = "onmessage = (event) => setTimeout(() => postMessage(event.data.id), event.data.ms);";
        worker = new Worker(URL.createObjectURL(new Blob([source], { type: "text/javascript" })));
        worker.onmessage = (event: MessageEvent<number>) => {
            pending.get(event.data)?.();
            pending.delete(event.data);
        };
    } catch {
        worker = null;
    }
    return worker;
}

export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
        const timer = timerWorker();
        if (!timer) {
            setTimeout(resolve, ms);
            return;
        }
        const id = nextId++;
        pending.set(id, resolve);
        timer.postMessage({ id, ms });
    });
}
