module.exports = {
  preset: "@vue/cli-plugin-unit-jest/presets/typescript-and-babel",
  // Jest 24 does not resolve the CommonJS export of the translator's nested Axios 1.x.
  moduleNameMapper: { "^axios$": require.resolve("axios") },
};
