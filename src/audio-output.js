export function canSelectAudioOutput(globalObject = window) {
  return typeof globalObject.HTMLMediaElement?.prototype?.setSinkId === "function";
}

export async function listAudioOutputDevices(mediaDevices = navigator.mediaDevices) {
  if (!mediaDevices?.enumerateDevices) {
    return {
      devices: [],
      unavailable: true
    };
  }

  const devices = await mediaDevices.enumerateDevices();
  return {
    devices: devices
      .filter((device) => device.kind === "audiooutput")
      .map((device) => ({
        deviceId: device.deviceId,
        label: device.label || "Audio output"
      })),
    unavailable: false
  };
}

export async function applyAudioOutputToElement(audio, deviceId) {
  if (!deviceId || typeof audio?.setSinkId !== "function") return false;
  try {
    await audio.setSinkId(deviceId);
    return true;
  } catch (error) {
    console.warn("Could not apply audio output to media element", error);
    return false;
  }
}

export async function applyAudioOutputToContext(context, deviceId) {
  if (!deviceId || typeof context?.setSinkId !== "function") return false;
  try {
    await context.setSinkId(deviceId);
    return true;
  } catch (error) {
    console.warn("Could not apply audio output to audio context", error);
    return false;
  }
}
