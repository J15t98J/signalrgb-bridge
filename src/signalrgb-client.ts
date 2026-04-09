const SIGNALRGB_HOST = process.env.SIGNALRGB_HOST ?? "localhost";
const BASE_URL = `http://${SIGNALRGB_HOST}:16038/api/v1`;

export interface SignalRGBState {
  enabled: boolean;
  global_brightness: number;
}

async function request(path: string, options?: RequestInit): Promise<unknown> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    throw new Error(`SignalRGB API ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export async function getState(): Promise<SignalRGBState> {
  const res = (await request("/lighting")) as {
    data: { attributes: SignalRGBState };
  };
  return res.data.attributes;
}

export async function setEnabled(enabled: boolean): Promise<void> {
  await request("/lighting/enabled", {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

export async function setBrightness(percent: number): Promise<void> {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  await request("/lighting/global_brightness", {
    method: "PATCH",
    body: JSON.stringify({ global_brightness: clamped }),
  });
}