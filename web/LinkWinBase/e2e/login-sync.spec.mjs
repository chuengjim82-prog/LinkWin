import { test, expect } from './helpers/browser.mjs'
import { loginSyncTests } from '../../shared/tests/login-sync.mjs'

loginSyncTests(test, expect, 'BASE')
