class WaveProcessor extends AudioWorkletProcessor {
    process (inputs) {
        const input = inputs[0];

        if (input.length > 0) {
            // mono
            const channel = input[0];
            this.port.postMessage(channel);
        }

        // keep processor alive
        return true;
    }
}

registerProcessor('wave-processor', WaveProcessor);
