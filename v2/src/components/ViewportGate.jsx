import { useEffect, useState } from 'react'
import { useI18n } from '../hooks/useI18n'

// Two supported viewport ranges; anything in between is unsupported.
// Mobile range stacks vertically; desktop range uses the horizontal-scroll layout.
// Aspect ratio bounds keep us out of the in-between formats where the layouts
// (panoramic ultrawide, near-square desktop, landscape phone) visibly break.
const MOBILE_MIN_W = 360
const MOBILE_MAX_W = 768
const MOBILE_MIN_H = 600
const MOBILE_MAX_AR = 0.95
const DESKTOP_MIN_W = 1024
const DESKTOP_MIN_H = 640
const DESKTOP_MIN_AR = 1.10
const DESKTOP_MAX_AR = 3.60

// The theme offered instead: it lays out at any size
const FLEXIBLE_THEME_ID = 'riso'

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key])

const getMode = (w, h) => {
  if (!w || !h) return null
  const ar = w / h
  if (
    w >= MOBILE_MIN_W && w <= MOBILE_MAX_W &&
    h >= MOBILE_MIN_H && ar <= MOBILE_MAX_AR
  ) return 'mobile'
  if (
    w >= DESKTOP_MIN_W && h >= DESKTOP_MIN_H &&
    ar >= DESKTOP_MIN_AR && ar <= DESKTOP_MAX_AR
  ) return 'desktop'
  return null
}

/**
 * Shows `children` only in the window sizes the neon layout supports. Outside
 * them, explains why and offers a theme that fits (`onPickTheme`).
 */
const ViewportGate = ({ themeId, onPickTheme, children }) => {
  const { t } = useI18n()
  const [w, setW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 0))
  const [h, setH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 0))

  useEffect(() => {
    let timer = null
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setW(window.innerWidth)
        setH(window.innerHeight)
      }, 120)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
    }
  }, [])

  const mode = getMode(w, h)
  if (mode) return children

  const names = { theme: t(`themes.${themeId}`), other: t(`themes.${FLEXIBLE_THEME_ID}`) }

  return (
    <main className="viewport-gate" id="main-content" tabIndex={-1}>
      <div className="viewport-gate-card">
        <h1 className="viewport-gate-title">{t('viewportGate.title')}</h1>
        <p className="viewport-gate-lead">{fill(t('viewportGate.lead'), names)}</p>
        <button type="button" className="btn primary viewport-gate-open" onClick={() => onPickTheme(FLEXIBLE_THEME_ID)}>
          {fill(t('viewportGate.open'), names)}
        </button>

        <div className="viewport-gate-ranges">
          <p>{fill(t('viewportGate.stay'), names)}</p>
          <ul>
            <li>{fill(t('viewportGate.desktop'), { w: DESKTOP_MIN_W, h: DESKTOP_MIN_H })}</li>
            <li>{fill(t('viewportGate.mobile'), { min: MOBILE_MIN_W, max: MOBILE_MAX_W, h: MOBILE_MIN_H })}</li>
          </ul>
          <p className="viewport-gate-current">{fill(t('viewportGate.current'), { w, h })}</p>
        </div>
      </div>
    </main>
  )
}

export default ViewportGate
