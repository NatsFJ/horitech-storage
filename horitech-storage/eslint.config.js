import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
  {files:['server/**/*.js'],extends:[js.configs.recommended],languageOptions:{sourceType:'commonjs',globals:globals.node},rules:{'no-unused-vars':['error',{argsIgnorePattern:'^_'}]}},

export default defineConfig([
  globalIgnores(['dist']),
  {files:['server/**/*.js'],extends:[js.configs.recommended],languageOptions:{sourceType:'commonjs',globals:globals.node},rules:{'no-unused-vars':['error',{argsIgnorePattern:'^_'}]}},
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
])
