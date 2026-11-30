import js from '@eslint/js';
import globals from 'globals';
import ts from 'typescript-eslint';

export default [
  { languageOptions: { globals: globals.browser } },
  js.configs.recommended,
  ...ts.configs.recommended,
  { ignores: ['**/dist/', '**/doc_build/', '**/target/', '**/src/assets/word-pdf/', 'packages/msg-parser-wasm/pkg/', '**/src/assets/libheif-wasm/'] },
];
