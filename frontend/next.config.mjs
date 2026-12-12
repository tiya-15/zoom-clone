const singleService = process.env.SERVE_UI === "1";

export default {
  devIndicators: false,
  output: singleService ? "export" : undefined,
  env: {
    NEXT_PUBLIC_SINGLE_SERVICE: singleService ? "1" : "0",
  },
};
