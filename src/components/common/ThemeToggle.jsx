import { Sun, Moon, Monitor } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useTranslation } from '../../i18n'

const icons = { light: Sun, dark: Moon, system: Monitor }

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const { t } = useTranslation()
  const Icon = icons[theme] || Monitor
  const label = t('header.theme.' + theme)
  return (
    <button type="button" onClick={toggleTheme}
      className="site-focus site-header-control rounded-lg bg-tertiary hover:bg-primary/10 transition-colors"
      aria-label={t('header.theme.change', {theme: label})} title={label}>
      <Icon className="size-5" aria-hidden="true" />
    </button>
  )
}
