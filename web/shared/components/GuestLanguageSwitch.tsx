import { Button, Dropdown } from "antd";
import { GlobalOutlined } from "@ant-design/icons";
import useLanguage, { setGuestLanguage } from "../i18n/useLanguage";

const guestLanguages = [
  { key: "zh", label: "中文" },
  { key: "en", label: "English" },
  { key: "ar", label: "العربية" },
] as const;

export default function GuestLanguageSwitch() {
  const {
    base,
    reference: { text },
  } = useLanguage();
  const language =
    guestLanguages.find((item) => item.key === base) ?? guestLanguages[0];
  return (
    <Dropdown
      autoFocus
      trigger={["click"]}
      menu={{
        selectable: true,
        selectedKeys: [language.key],
        items: guestLanguages.map((item) => ({
          ...item,
          onClick: () => setGuestLanguage(item.key),
        })),
      }}
    >
      <Button
        type="text"
        icon={<GlobalOutlined aria-hidden />}
        aria-haspopup="menu"
        aria-label={text("Login.Language") + " · " + language.label}
      >
        {language.label}
      </Button>
    </Dropdown>
  );
}
