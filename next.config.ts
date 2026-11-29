import type { NextConfig } from "next";

// "standalone" gives a small self-contained server for the Docker image.
const nextConfig: NextConfig = { output: "standalone" };

export default nextConfig;
