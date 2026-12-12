const singleService = process.env.SERVE_UI === "1";

const nextConfig = {
  devIndicators: false,
  output: singleService ? "export" : undefined,
  env: {
    NEXT_PUBLIC_SINGLE_SERVICE: singleService ? "1" : "0",
  },
};

export default nextConfig;
