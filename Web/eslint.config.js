import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/**
 * Blocks imports of outer layers so dependencies only ever point inward.
 * @param {string} layer Folder under src the rule applies to.
 * @param {string[]} forbidden Folders under src that the layer must not import.
 */
function layer(layer, forbidden) {
  return {
    files: [`src/${layer}/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: forbidden.map((name) => `**/${name}`), message: `${layer} must not depend on this layer.` }] },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: 'ImportExpression', message: 'Use static imports, so layer rules can be checked.' },
      ],
    },
  };
}

export default tseslint.config(
  { ignores: ['dist', 'types', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
      '@typescript-eslint/explicit-member-accessibility': ['error', { accessibility: 'explicit' }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
  {
    // Test helpers rely on inferred types to expose their mocks.
    files: ['tests/**/*.ts'],
    rules: { '@typescript-eslint/explicit-function-return-type': 'off' },
  },
  layer('abstractions', ['domain', 'games', 'infrastructure', 'application']),
  layer('domain', ['games', 'infrastructure', 'application']),
  layer('games', ['infrastructure', 'application']),
  // The composition root, src/main.ts, is the only place that connects the application to its infrastructure.
  layer('application', ['infrastructure']),
  layer('infrastructure', ['domain', 'games', 'application']),
);
