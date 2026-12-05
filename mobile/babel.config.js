module.exports = function (api) {
  api.cache(true);
  // babel-preset-expo configures the Reanimated plugin automatically
  return { presets: ['babel-preset-expo'] };
};
