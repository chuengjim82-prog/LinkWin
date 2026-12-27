import { test, expect } from '@playwright/test'
import { languageSwitchTest } from '../../shared/tests/language-switch.mjs'

languageSwitchTest(test, expect, '/#/basc/language')
