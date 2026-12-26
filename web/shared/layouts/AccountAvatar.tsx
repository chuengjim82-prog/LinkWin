import { useEffect, useState, useSyncExternalStore } from 'react'
import { LoadingOutlined } from '@ant-design/icons'
import { message } from 'antd'
import { sso } from '@/sso'
import useLanguage from '../i18n/useLanguage'
import useFilePicker from '../useFilePicker'
import styles from './HeaderBar.module.css'

const formats = ['image/jpeg', 'image/png', 'image/webp']

async function validImage(file: File) {
  if (!formats.includes(file.type) || !file.size || file.size > 2 * 1024 * 1024) return false
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return true
  } catch {
    return false
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Photo({ id, fallback }: { id: number; fallback: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    let url: string | undefined
    sso
      .avatarImage(id, controller.signal)
      .then((image) => {
        if (controller.signal.aborted) return
        url = URL.createObjectURL(image)
        setSrc(url)
      })
      .catch(() => {
        // 文件不可用时保留姓名首字，仍可点击重新上传。
      })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  return src ? <img src={src} alt="" onError={() => setSrc('')} /> : fallback
}

export default function AccountAvatar({ name }: { name: string }) {
  const { ui } = useLanguage()
  const avatarId = useSyncExternalStore(sso.subscribe, () => sso.read()?.avatarId ?? 0)
  const [saving, setSaving] = useState(false)
  const [notice, holder] = message.useMessage({ top: 64, pauseOnHover: false })
  const title = ui('Button.ChangeAvatar')
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? ''
  const { pick, inputProps } = useFilePicker(async (file) => {
    if (saving) return
    const account = sso.read()?.userName
    setSaving(true)
    try {
      if (!(await validImage(file))) {
        void notice.warning({ key: 'avatar', content: ui('Message.AvatarInvalid') })
        return
      }
      if (!account || account !== sso.read()?.userName) return
      await sso.uploadAvatar(file)
      void notice.success({ key: 'avatar', content: ui('Message.AvatarSaved') })
    } catch {
      void notice.error({ key: 'avatar', content: ui('Message.AvatarFailed') })
    } finally {
      setSaving(false)
    }
  }, formats.join(','))

  return (
    <>
      {holder}
      <input {...inputProps} />
      <button
        type="button"
        className={styles.avatarButton}
        title={title}
        aria-label={title}
        aria-busy={saving}
        disabled={saving}
        onClick={() => pick()}
      >
        <span aria-hidden className={styles.avatar}>
          {avatarId ? <Photo key={avatarId} id={avatarId} fallback={initial} /> : initial}
          {saving && <LoadingOutlined className={styles.avatarSaving} />}
        </span>
      </button>
    </>
  )
}
