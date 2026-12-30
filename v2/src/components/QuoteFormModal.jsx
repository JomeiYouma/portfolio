import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useDialog } from '../hooks/useDialog'
import { useI18n } from '../hooks/useI18n'

const FORMSPREE_ENDPOINT = import.meta.env.VITE_FORMSPREE_ENDPOINT
  || 'https://formspree.io/f/mrejngjj'

const initialState = {
  name: '',
  email: '',
  projectType: 'create',
  budget: '',
  timeline: '',
  message: '',
}

const FIELD_ID = { name: 'quote-name', email: 'quote-email', message: 'quote-message' }
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Keys of quoteForm.errors, in the order the fields appear
const validate = ({ name, email, message }) => {
  const errors = {}
  if (!name.trim()) errors.name = 'name'
  if (!email.trim()) errors.email = 'email'
  else if (!EMAIL_SHAPE.test(email.trim())) errors.email = 'emailFormat'
  if (!message.trim()) errors.message = 'message'
  return errors
}

const QuoteFormModal = ({ isOpen, onClose, initialProjectType }) => {
  const { t } = useI18n()
  const [values, setValues] = useState(initialState)
  const [status, setStatus] = useState('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [errors, setErrors] = useState({})
  const closeRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    setValues((v) => ({ ...v, projectType: initialProjectType || v.projectType }))
    setStatus('idle')
    setErrorMsg('')
    setErrors({})
  }, [isOpen, initialProjectType])
  useDialog(isOpen, onClose, closeRef)

  const update = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current))
  }

  // Ties a required field to its message for assistive tech
  const requiredProps = (key) => ({
    id: FIELD_ID[key],
    required: true,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${FIELD_ID[key]}-error` : undefined,
  })
  const fieldError = (key) => errors[key] && (
    <p id={`${FIELD_ID[key]}-error`} className="quote-field-error">{t(`quoteForm.errors.${errors[key]}`)}</p>
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (status === 'loading') return
    const found = validate(values)
    setErrors(found)
    const firstInvalid = Object.keys(found)[0]
    if (firstInvalid) {
      setStatus('idle')
      // Once the messages are rendered, so that the field is announced with its own
      requestAnimationFrame(() => document.getElementById(FIELD_ID[firstInvalid])?.focus())
      return
    }
    setStatus('loading')
    setErrorMsg('')
    try {
      const projectLabel = t(`services.items.${values.projectType}.title`) || values.projectType
      const subject = `${t('services.cta')} : ${projectLabel}`
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          projectType: projectLabel,
          budget: values.budget,
          timeline: values.timeline,
          message: values.message.trim(),
          _subject: subject,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data?.errors?.[0]?.message || `HTTP ${res.status}`)
      }
      setStatus('success')
      setValues(initialState)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message || 'unknown')
    }
  }

  if (!isOpen) return null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-overlay"
          role="presentation"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="modal-content quote-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-form-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              ref={closeRef}
              type="button"
              className="modal-close cursor-target"
              onClick={onClose}
              aria-label={t('quoteForm.close')}
            >×</button>

            <h3 id="quote-form-title">{t('quoteForm.title')}</h3>
            <p className="quote-modal-lead">{t('quoteForm.lead')}</p>

            {status === 'success' ? (
              <div className="quote-form-success" role="status">
                <p className="quote-form-success-title">{t('quoteForm.successTitle')}</p>
                <p>{t('quoteForm.successBody')}</p>
                <button
                  type="button"
                  className="btn primary cursor-target"
                  onClick={onClose}
                >{t('quoteForm.close')}</button>
              </div>
            ) : (
              <form className="quote-form" onSubmit={handleSubmit} noValidate>
                <p className="quote-form-hint">{t('quoteForm.requiredHint')}</p>

                <div className="quote-field">
                  <label htmlFor={FIELD_ID.name}>{t('quoteForm.name')} *</label>
                  <input
                    {...requiredProps('name')}
                    type="text"
                    autoComplete="name"
                    value={values.name}
                    onChange={update('name')}
                    className="cursor-target"
                  />
                  {fieldError('name')}
                </div>

                <div className="quote-field">
                  <label htmlFor={FIELD_ID.email}>{t('quoteForm.email')} *</label>
                  <input
                    {...requiredProps('email')}
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={update('email')}
                    className="cursor-target"
                  />
                  {fieldError('email')}
                </div>

                <label className="quote-field">
                  <span>{t('quoteForm.projectType')}</span>
                  <select
                    value={values.projectType}
                    onChange={update('projectType')}
                    className="cursor-target"
                  >
                    <option value="create">{t('services.items.create.title')}</option>
                    <option value="update">{t('services.items.update.title')}</option>
                    <option value="gamify">{t('services.items.gamify.title')}</option>
                    <option value="other">{t('quoteForm.other')}</option>
                  </select>
                </label>

                <div className="quote-field-row">
                  <label className="quote-field">
                    <span>{t('quoteForm.budget')}</span>
                    <input
                      type="text"
                      placeholder={t('quoteForm.budgetPlaceholder')}
                      value={values.budget}
                      onChange={update('budget')}
                      className="cursor-target"
                    />
                  </label>

                  <label className="quote-field">
                    <span>{t('quoteForm.timeline')}</span>
                    <input
                      type="text"
                      placeholder={t('quoteForm.timelinePlaceholder')}
                      value={values.timeline}
                      onChange={update('timeline')}
                      className="cursor-target"
                    />
                  </label>
                </div>

                <div className="quote-field">
                  <label htmlFor={FIELD_ID.message}>{t('quoteForm.message')} *</label>
                  <textarea
                    {...requiredProps('message')}
                    rows={5}
                    value={values.message}
                    onChange={update('message')}
                    className="cursor-target"
                  />
                  {fieldError('message')}
                </div>

                <p className="quote-form-privacy">{t('quoteForm.privacy')}</p>

                {status === 'error' && (
                  <p className="quote-form-error" role="alert">
                    {t('quoteForm.errorBody')} ({errorMsg})
                  </p>
                )}

                <div className="quote-form-actions">
                  <button
                    type="button"
                    className="btn ghost cursor-target"
                    onClick={onClose}
                  >{t('quoteForm.cancel')}</button>
                  <button
                    type="submit"
                    className="btn primary cursor-target"
                    disabled={status === 'loading'}
                  >
                    {status === 'loading' ? t('quoteForm.sending') : t('quoteForm.send')}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export default QuoteFormModal
