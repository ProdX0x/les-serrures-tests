// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

const COLOR = '/^(#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\()/';

module.exports = defineConfig([
  expoConfig,
  prettier,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', 'android/*', 'ios/*', 'outils/*'],
  },
  {
    // Toute couleur doit venir du thème : une couleur écrite en dur ailleurs est refusée.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${COLOR}]`, message: 'Couleur hors du thème : utilise les couleurs de @/theme.' },
        {
          selector: `TemplateElement[value.raw=${COLOR}]`,
          message: 'Couleur hors du thème : utilise les couleurs de @/theme.',
        },
      ],
    },
  },
]);
