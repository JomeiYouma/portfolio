import { useI18n } from '../hooks/useI18n'

const TABS = ['legal', 'terms', 'privacy']

const LegalLinks = ({ onOpenLegal, className = '' }) => {
  const { t } = useI18n()
  return (
    <div className={`legal-pills ${className}`} role="group" aria-label={t('legal.legal.tab')}>
      {TABS.map((tab) => (
        <button key={tab} type="button" className="legal-pill cursor-target" onClick={() => onOpenLegal(tab)}>
          {t(`legal.${tab}.short`)}
        </button>
      ))}
    </div>
  )
}

export default LegalLinks
