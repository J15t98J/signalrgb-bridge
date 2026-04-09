import * as signalrgb from "./signalrgb-client.ts";
import { createServer } from "./matter-device.ts";

async function main() {
  console.log("[bridge] Fetching current SignalRGB state...");
  const initialState = await signalrgb.getState();
  console.log(
      `[bridge] SignalRGB: enabled=${initialState.enabled}, brightness=${initialState.global_brightness}%`,
  );

  const server = await createServer(initialState);

  if (!server.lifecycle.isCommissioned) {
    const {qrPairingCode, manualPairingCode} =
        server.state.commissioning.pairingCodes;

    console.log("\n[bridge] Device is not yet commissioned. Pair using:\n");
    console.log(`[bridge] QR code: https://project-chip.github.io/connectedhomeip/qrcode.html?data=${qrPairingCode}`);
    console.log(`[bridge] Manual pairing code: ${manualPairingCode}\n`);
  } else {
    console.log("[bridge] Device is already commissioned.");
  }

  await server.start();
  console.log("[bridge] Matter server running.");

  process.on("SIGINT", async () => {
    console.log("\n[bridge] Shutting down...");
    await server.close();
    process.exit(0);
  });
}

(async () => {
  await main()
})();