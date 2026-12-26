import { test, expect } from '@playwright/test'
import { loginSyncTests } from '../../shared/tests/login-sync.mjs'

loginSyncTests(test, expect, 'BZSS')
