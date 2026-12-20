import { useId, type CSSProperties, type ReactNode } from "react";
import { Drawer, type DrawerProps } from "antd";
import BackButton from "./BackButton";
import useLanguage from "../i18n/useLanguage";
import styles from "./EditorDrawer.module.css";

type Props = Omit<DrawerProps, "title" | "onClose" | "closable" | "styles"> & {
  title: ReactNode;
  onClose: () => void;
  saving?: boolean;
  showBack?: boolean;
  styles?: { mask?: CSSProperties; footer?: CSSProperties };
};

export default function PageDrawer({
  title,
  onClose,
  saving = false,
  showBack = true,
  styles: drawerStyles,
  ...props
}: Props) {
  const { label } = useLanguage();
  const titleId = useId();
  const close = () => {
    if (!saving) onClose();
  };
  return (
    <Drawer
      {...props}
      aria-labelledby={titleId}
      title={
        <div className={styles.drawerHeading}>
          {showBack && (
            <BackButton disabled={saving} onClick={close}>
              {label("Back")}
            </BackButton>
          )}
          <h1 id={titleId} className={styles.drawerTitle}>{title}</h1>
        </div>
      }
      styles={{ ...drawerStyles, ...(showBack && { header: { paddingBlock: 6 } }) }}
      closable={{ placement: "end", disabled: saving }}
      keyboard={!saving && (props.keyboard ?? true)}
      onClose={close}
    />
  );
}
