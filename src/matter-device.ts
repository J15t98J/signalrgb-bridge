import { Endpoint, ServerNode, VendorId } from "@matter/main";
import { DimmableLightDevice } from "@matter/node/devices/dimmable-light";
import type { SignalRGBState } from "./signalrgb-client.ts";
import * as signalrgb from "./signalrgb-client.ts";

export async function createServer(initialState: SignalRGBState) {
  const server = await ServerNode.create({
    id: "signalrgb-bridge",

    productDescription: {
      name: "SignalRGB Bridge",
      deviceType: DimmableLightDevice.deviceType,
    },

    basicInformation: {
      vendorName: "signalrgb-bridge",
      vendorId: VendorId(0xfff1),
      nodeLabel: "PC Lights",
      productName: "SignalRGB Bridge",
      productLabel: "PC Lights",
      productId: 1,
      serialNumber: "signalrgb-0001",
      uniqueId: "signalrgb-bridge-001",
    },
  });

  const light = new Endpoint(DimmableLightDevice, { id: "pc-lights" });
  await server.add(light);

  // Seed initial state from SignalRGB before registering event handlers
  // to avoid triggering a redundant call back to SignalRGB
  await light.set({
    onOff: { onOff: initialState.enabled },
    levelControl: {
      currentLevel: Math.round((initialState.global_brightness / 100) * 254),
    },
  });

  light.events.onOff.onOff$Changed.on(async (value) => {
    console.log(`[matter] onOff → ${value}`);
    await signalrgb.setEnabled(value);
  });

  light.events.levelControl.currentLevel$Changed.on(async (value) => {
    if (value === null) return;
    const percent = Math.round((value / 254) * 100);
    console.log(`[matter] brightness → ${percent}%`);
    await signalrgb.setBrightness(percent);
  });

  return server;
}