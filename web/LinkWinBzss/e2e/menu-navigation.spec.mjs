import { test, expect } from '@playwright/test'
import { menuNavigationTests } from '../../shared/tests/menu-navigation.mjs'

menuNavigationTests(test, expect, {
  prefix: '',
  country: '/basc/country',
  city: '/basc/city',
  currency: '/basc/currency'
})
