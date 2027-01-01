import JobList from '@/components/Jobs/JobList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
export default function OrderMasarPage() {
  return (
    <JobList kind="order-masar" desktop={desktopColumns} mobile={MobileCards} styles={styles} />
  )
}
