type Entry = { promise: Promise<unknown>; expires: number; controller: AbortController }

export class OptionCache {
  private readonly entries = new Map<string, Entry>()

  // 相同路径共用一个请求。组件卸载由调用方忽略结果，不中断其他使用者。
  get<T>(key: string, minutes: number, load: (signal: AbortSignal) => Promise<T>): Promise<T>
  get(
    key: string,
    minutes: number,
    load: (signal: AbortSignal) => Promise<unknown>
  ): Promise<unknown> {
    // 远程搜索会产生不同关键字，限制已完成请求的占用。
    for (const [path, item] of this.entries) {
      if (item.expires <= Date.now() || (this.entries.size >= 128 && item.expires !== Infinity))
        this.entries.delete(path)
    }
    const previous = this.entries.get(key)
    if (previous && previous.expires > Date.now()) return previous.promise
    const controller = new AbortController()
    const promise = load(controller.signal)
      .then((value) => {
        controller.signal.throwIfAborted()
        const current = this.entries.get(key)
        if (current?.controller === controller) current.expires = Date.now() + minutes * 60000
        return value
      })
      .catch((error: unknown) => {
        if (this.entries.get(key)?.controller === controller) this.entries.delete(key)
        throw error
      })
    this.entries.set(key, { promise, expires: Infinity, controller })
    return promise
  }
  invalidate(path?: string) {
    for (const [key, entry] of this.entries) {
      if (
        !path ||
        (path.endsWith('/') && key.startsWith(path)) ||
        path === key.split('?')[0] ||
        path.startsWith(key.split('?')[0] + '/')
      ) {
        this.entries.delete(key)
        if (!path) entry.controller.abort()
      }
    }
  }
}
export const optionsCache = new OptionCache()
