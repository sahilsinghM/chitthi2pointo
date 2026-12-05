// Force Next to use WASM bindings before trying native SWC to avoid SIGBUS on
// this dev machine. Set NEXT_USE_NATIVE_SWC=1 (e.g. on a normal Linux server)
// to use the native binary instead.
if (!process.env.NEXT_USE_NATIVE_SWC) {
  process.versions.webcontainer = "1";
}
