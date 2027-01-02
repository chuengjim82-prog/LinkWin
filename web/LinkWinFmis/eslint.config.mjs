import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

import { frontendConfig } from '../scripts/eslint.mjs'
export default frontendConfig({
  js,
  defineConfig,
  globalIgnores,
  prettier,
  reactHooks,
  globals,
  tseslint,
  root: import.meta.dirname
})
