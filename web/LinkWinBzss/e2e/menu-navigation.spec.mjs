import { test, expect } from '@playwright/test'
import { menuNavigationTests } from '../../shared/tests/menu-navigation.mjs'

menuNavigationTests(test, expect, {
  prefix: '',
  country: '/countries',
  city: '/cities',
  currency: '/currencies'
})
