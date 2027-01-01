import OptionManager from '@shared/optionManagement'
import * as desktop from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import { optionAdmin } from '@/api/Basc/OptionAdmin'

export default function OptionPage() {
  return (
    <OptionManager
      api={optionAdmin}
      desktop={desktop}
      mobile={MobileCards}
      className={styles.page}
    />
  )
}
