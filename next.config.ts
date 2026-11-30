import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server action arguments include private contact-form fields.
  logging: { serverFunctions: false },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  allowedDevOrigins: ["192.168.0.7"],
};

export default nextConfig;
