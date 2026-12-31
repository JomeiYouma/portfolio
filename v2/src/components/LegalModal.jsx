import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { useDialog } from '../hooks/useDialog'
import { useI18n } from '../hooks/useI18n'

const LegalDialog = ({ onClose, initialTab }) => {
  const { t } = useI18n()
  const [tab, setTab] = useState(initialTab)
  const closeRef = useRef(null)

  useDialog(true, onClose, closeRef)

  const blocks = t(`legal.${tab}.blocks`)

  return createPortal(
    <motion.div
      className="modal-overlay"
      role="presentation"
      onClick={onClose}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <motion.div
        className="modal-content legal-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          ref={closeRef}
          type="button"
          className="modal-close cursor-target"
          onClick={onClose}
          aria-label={t('legal.close')}
        >×</button>

        <div className="legal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'legal'}
            className={`legal-tab cursor-target${tab === 'legal' ? ' is-active' : ''}`}
            onClick={() => setTab('legal')}
          >{t('legal.legal.tab')}</button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'terms'}
            className={`legal-tab cursor-target${tab === 'terms' ? ' is-active' : ''}`}
            onClick={() => setTab('terms')}
          >{t('legal.terms.tab')}</button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'privacy'}
            className={`legal-tab cursor-target${tab === 'privacy' ? ' is-active' : ''}`}
            onClick={() => setTab('privacy')}
          >{t('legal.privacy.tab')}</button>
        </div>

        <h3 id="legal-modal-title">{t(`legal.${tab}.title`)}</h3>
        <p className="legal-updated">{t('legal.updated')}</p>

        <div className="legal-body">
          {Array.isArray(blocks) && blocks.map((block, idx) => (
            <section key={idx} className="legal-block">
              <h4>{block.heading}</h4>
              {Array.isArray(block.body)
                ? block.body.map((line, i) => <p key={i}>{line}</p>)
                : <p>{block.body}</p>}
            </section>
          ))}
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}

/** Mounted only while open, so it always starts on the tab that was asked for */
const LegalModal = ({ isOpen, onClose, tab = 'legal' }) => (
  isOpen ? <LegalDialog onClose={onClose} initialTab={tab} /> : null
)

export default LegalModal
