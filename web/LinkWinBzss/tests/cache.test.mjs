import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OptionCache } from '../src/api/Common/OptionCache.ts'

test('并发请求合并，过期和写入后重读', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 100 })
  const cache = new OptionCache()
  let calls = 0
  const get = () => cache.get('/city?countryId=1', 1, async () => ++calls)
  assert.deepEqual(await Promise.all([get(), get()]), [1, 1])
  assert.equal(await get(), 1)
  t.mock.timers.tick(60001)
  assert.equal(await get(), 2)
  cache.invalidate('/city/42')
  assert.equal(await get(), 3)
})
test('失败后可重试，会话清空后丢弃在途响应', async () => {
  const cache = new OptionCache()
  await assert.rejects(
    cache.get('a', 2, async () => {
      throw Error('offline')
    })
  )
  const first = cache.get('a', 2, async () => 1)
  cache.invalidate()
  const next = cache.get('a', 2, async () => 2)
  await assert.rejects(first, { name: 'AbortError' })
  assert.equal(await next, 2)
  assert.equal(await cache.get('a', 2, async () => 3), 2)
})
