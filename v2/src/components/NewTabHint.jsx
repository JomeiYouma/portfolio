import { useI18n } from '../hooks/useI18n'

/**
 * Closes the text of a link that opens a new tab, for screen readers. Used
 * instead of an aria-label, which would replace the visible text of the link
 * (and with it what a voice-control user can say).
 */
const NewTabHint = () => {
  const { t } = useI18n()
  return <span className="sr-only"> ({t('accessibility.opensNewTab')})</span>
}

export default NewTabHint
