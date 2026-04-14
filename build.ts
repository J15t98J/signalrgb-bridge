import {readFile, writeFile} from "fs/promises"


// https://github.com/oven-sh/bun/issues/19916
const GUI_SUBSYSTEM = 0x2
const CONSOLE_SUBSYSTEM = 0x3
async function setWindowsSubsystem(filePath: string) {
    const data = await readFile(filePath);
    const buffer = Buffer.from(data);

    const peOffset = buffer.readUInt32LE(0x3C);
    const subsystemOffset = peOffset + 0x5C;
    const currentSubsystem = buffer.readUInt16LE(subsystemOffset);

    if (currentSubsystem !== CONSOLE_SUBSYSTEM) {
        console.error(`Unexpected subsystem value: 0x${currentSubsystem.toString(16)}`)
    } else {
        buffer.writeUInt16LE(GUI_SUBSYSTEM, subsystemOffset)
        await writeFile(filePath, buffer)
        console.log(`Modified subsystem value at ${filePath}`)
    }
}


const pkg = await Bun.file("package.json").json()

await Bun.build({
    target: "bun",
    entrypoints: ["./src/index.ts"], // adjust to your entrypoint
    compile: {
        outfile: `./signalrgb-bridge-v${pkg.version}.exe`,
        windows: {
            title: "SignalRGB Bridge",
            description: "SignalRGB Bridge", // this is the process name in Task Manager
            version: pkg.version,
            publisher: pkg.publisher,
            hideConsole: true,
        }
    },
    minify: false, // throws an error about unknown log format otherwise, and only saves <5% anyway
    bytecode: true,
}).then(build => setWindowsSubsystem(build.outputs.at(0)!.path))




