import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Log bawaan `next dev` mencetak argumen server action, termasuk password login.
  logging: { serverFunctions: false },
};

export default nextConfig;
