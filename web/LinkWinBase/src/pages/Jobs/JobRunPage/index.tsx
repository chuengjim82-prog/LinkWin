import JobList from '@/components/Jobs/JobList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
export default function JobRunPage() {
  return <JobList kind="job-run" desktop={desktopColumns} mobile={MobileCards} styles={styles} />
}
