// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*'],
  },
  {
    rules: {
      // Reanimated shared values are written with `sharedValue.value = x` by design. The React Compiler rule reads that
      // as mutating a hook result and cannot tell the two apart, so it is switched off for the whole project.
      'react-hooks/immutability': 'off',
    },
  },
]);
