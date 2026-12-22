import { test, expect } from './helpers/browser.mjs'
import { menuNavigationTests } from '../../shared/tests/menu-navigation.mjs'

menuNavigationTests(test, expect, {
  prefix: '/#',
  country: '/base/country',
  city: '/base/city',
  currency: '/base/currency'
})
