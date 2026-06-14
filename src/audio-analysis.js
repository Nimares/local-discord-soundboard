import { normalizePeakAmplitude } from "./clip-utils.js";

export function readDuration(blob) {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    const url = URL.createObjectURL(blob);
    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : null;
      URL.revokeObjectURL(url);
      resolve(duration);
    });
    audio.addEventListener("error", () => {
      URL.revokeObjectURL(url);
      reject(new Error("metadata unavailable"));
    });
    audio.src = url;
  });
}

export async function analyzeAudio(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const audioContext = new AudioContext();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
  const waveform = buildWaveformFromBuffer(audioBuffer);
  const peakAmplitude = measurePeakFromBuffer(audioBuffer);
  await audioContext.close();
  return { waveform, peakAmplitude };
}

export async function measurePeakAmplitude(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const audioContext = new AudioContext();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
  const peakAmplitude = measurePeakFromBuffer(audioBuffer);
  await audioContext.close();
  return peakAmplitude;
}

export function buildWaveformFromBuffer(audioBuffer) {
  const channel = audioBuffer.getChannelData(0);
  const buckets = 48;
  const bucketSize = Math.max(1, Math.floor(channel.length / buckets));
  const values = [];
  for (let index = 0; index < buckets; index += 1) {
    let sum = 0;
    const start = index * bucketSize;
    const end = Math.min(channel.length, start + bucketSize);
    for (let sample = start; sample < end; sample += 1) {
      sum += Math.abs(channel[sample]);
    }
    values.push(Math.min(1, sum / (end - start || 1) * 2.8));
  }
  return values;
}

export function measurePeakFromBuffer(audioBuffer) {
  let peak = 0;
  for (let channelIndex = 0; channelIndex < audioBuffer.numberOfChannels; channelIndex += 1) {
    const channel = audioBuffer.getChannelData(channelIndex);
    for (let index = 0; index < channel.length; index += 1) {
      peak = Math.max(peak, Math.abs(channel[index]));
    }
  }
  return normalizePeakAmplitude(peak);
}
