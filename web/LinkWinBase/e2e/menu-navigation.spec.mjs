import { test, expect } from './helpers/browser.mjs'
import { menuNavigationTests } from '../../shared/tests/menu-navigation.mjs'

menuNavigationTests(test, expect, {
  prefix: '/#',
  country: '/basc/countries',
  city: '/basc/cities',
  currency: '/basc/currencies'
})
