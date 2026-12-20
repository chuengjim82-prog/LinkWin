import { LeftOutlined } from "@ant-design/icons";
import styles from "./BackButton.module.css";

type Props = {
  children: string;
  onClick: () => void;
  disabled?: boolean;
  "aria-label"?: string;
};

export default function BackButton({ children, ...props }: Props) {
  return (
    <button type="button" className={styles.back} {...props}>
      <LeftOutlined aria-hidden />
      {children}
    </button>
  );
}
