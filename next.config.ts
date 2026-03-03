import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Excalidraw uses dynamic imports and needs this
  transpilePackages: ["@excalidraw/excalidraw"],
};

export default nextConfig;
