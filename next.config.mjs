/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Local-only workaround for this dev machine's SIGBUS on native SWC.
    webpackBuildWorker: false,
    useLightningcss: false,
    useWasmBinary: !process.env.NEXT_USE_NATIVE_SWC,
    workerThreads: false
  }
};

export default nextConfig;
