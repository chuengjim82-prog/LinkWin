import { useEffect } from 'react'

export default function useDocumentTitle(title: string | undefined, app: string) {
  useEffect(() => {
    const previous = document.title
    document.title = title ? `${title} · ${app}` : app
    return () => {
      document.title = previous
    }
  }, [title, app])
}
