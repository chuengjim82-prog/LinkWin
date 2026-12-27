import { test, expect } from '@playwright/test'
import { avatarTest } from '../../shared/tests/avatar.mjs'

avatarTest(test, expect, '/#/basc/language')
