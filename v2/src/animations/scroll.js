import { gsap } from 'gsap'

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// ─── State ────────────────────────────────────────────────────────────────────
let currentIndex = 0
let isAnimating  = false
let sectionEls   = []

const DURATION = 0.75
const EASE     = 'power3.inOut'

const pageOf = (index) => sectionEls[index]?.querySelector('.section-inner')

// ─── Core snap ───────────────────────────────────────────────────────────────
const goToIndex = (index, duration = DURATION, { keepPageScroll = false } = {}) => {
  if (isAnimating) return
  const clamped = Math.max(0, Math.min(index, sectionEls.length - 1))
  if (clamped === currentIndex && duration !== 0) return

  // A page is entered from its top, wherever it was left, unless focus is further down
  if (clamped !== currentIndex && !keepPageScroll) pageOf(clamped)?.scrollTo(0, 0)

  isAnimating  = true
  currentIndex = clamped

  const main = document.querySelector('main')
  // Round to integer pixels so the resting position aligns to the device pixel
  // grid (fractional translations disable ClearType subpixel rendering and
  // make body copy look fuzzy on Windows). GSAP's default `force3D: 'auto'`
  // adds translateZ(0) for the duration of the tween, then removes it on
  // completion — that brings ClearType back at rest without us juggling
  // will-change manually.
  const targetX = Math.round(-(window.innerWidth * clamped))

  gsap.to(main, {
    x: targetX,
    duration,
    ease: EASE,
    onComplete: () => { isAnimating = false },
  })

  const p = sectionEls.length > 1 ? clamped / (sectionEls.length - 1) : 0
  document.documentElement.style.setProperty('--scroll-progress', p.toFixed(3))
  window.dispatchEvent(new CustomEvent('sectionChange', { detail: { index: clamped } }))
}

// ─── Pages taller than the window ────────────────────────────────────────────
// On a short screen a section can overflow; its scrollbar is hidden and the
// wheel and arrows drive the strip, so they have to scroll it explicitly.
const PAGE_END_PAUSE_MS = 180
let lastPageScroll = -Infinity

/** Scrolls the current section by `delta` px; false if there is nothing left that way */
const scrollPage = (delta, behavior = 'instant') => {
  const page = pageOf(currentIndex)
  if (!page) return false
  const room = delta > 0 ? page.scrollHeight - page.clientHeight - page.scrollTop : page.scrollTop
  if (room <= 1) return false
  page.scrollBy({ top: delta, behavior })
  return true
}

// ─── Wheel / Trackpad ────────────────────────────────────────────────────────
// Strategy: fire on the FIRST wheel event that crosses the threshold.
// Then lock (isAnimating) until the snap animation completes.
// This works for both mouse wheels (large deltaY) and trackpads (small deltaY).

const WHEEL_THRESHOLD = 30   // px — enough to distinguish intent from noise

// A dialog scrolls and takes the arrow keys itself; the strip behind stays put
const dialogOpen = () => document.body.classList.contains('is-modal-open')

const onWheel = (e) => {
  if (dialogOpen()) return
  e.preventDefault()

  // Already animating → swallow all events until done
  if (isAnimating) return

  const delta = e.deltaY + e.deltaX   // trackpad can send horizontal too

  // A page taller than the window scrolls first. The strip only moves on a new
  // gesture, not on the inertia of the one that reached the end of the page.
  if (scrollPage(delta)) { lastPageScroll = e.timeStamp; return }
  if (e.timeStamp - lastPageScroll < PAGE_END_PAUSE_MS) { lastPageScroll = e.timeStamp; return }

  if (Math.abs(delta) >= WHEEL_THRESHOLD) {
    goToIndex(currentIndex + (delta > 0 ? 1 : -1))
  }
}

// ─── Touch ────────────────────────────────────────────────────────────────────
let touchStartX = 0
let touchStartY = 0

const onTouchStart = (e) => {
  touchStartX = e.touches[0].clientX
  touchStartY = e.touches[0].clientY
}

const onTouchEnd = (e) => {
  if (dialogOpen()) return
  const dx = touchStartX - e.changedTouches[0].clientX
  const dy = touchStartY - e.changedTouches[0].clientY
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
    goToIndex(currentIndex + (dx > 0 ? 1 : -1))
  }
}

// ─── Keyboard ─────────────────────────────────────────────────────────────────
const onKeyDown = (e) => {
  if (dialogOpen()) return
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
  const step = { ArrowDown: 90, ArrowUp: -90, PageDown: 400, PageUp: -400 }[e.key]
  if (step && !isAnimating && scrollPage(step, 'smooth')) { e.preventDefault(); return }
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); goToIndex(currentIndex + 1) }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); goToIndex(currentIndex - 1) }
  else if (e.key === 'Home') { e.preventDefault(); goToIndex(0) }
  else if (e.key === 'End')  { e.preventDefault(); goToIndex(sectionEls.length - 1) }
}

// ─── Focus ────────────────────────────────────────────────────────────────────
// Tab can reach a control of another page: the strip follows, at once if it was
// already on its way somewhere
const onFocusIn = (e) => {
  const index = sectionEls.findIndex((el) => el.contains(e.target))
  if (index === -1 || index === currentIndex) return
  gsap.killTweensOf(document.querySelector('main'))
  isAnimating = false
  goToIndex(index, DURATION, { keepPageScroll: true })
}

// ─── Resize ───────────────────────────────────────────────────────────────────
let resizeTimer = null
const onResize = () => {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => goToIndex(currentIndex, 0), 150)
}

// ─── Mode detection ──────────────────────────────────────────────────────────
const detectMode = () => {
  const isMobile = window.innerWidth <= 768 || 'ontouchstart' in window
  return (isMobile || prefersReducedMotion()) ? 'vertical' : 'horizontal'
}

let currentMode = null
let teardownHorizontal = null

const enterHorizontal = () => {
  const main = document.querySelector('main')
  sectionEls = Array.from(document.querySelectorAll('section[data-section]'))
  if (!main || sectionEls.length < 2) return () => {}

  currentIndex = 0
  isAnimating  = false
  gsap.set(main, { x: 0 })

  // Non-passive wheel so we can preventDefault and block native scroll
  window.addEventListener('wheel',      onWheel,      { passive: false })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchend',   onTouchEnd,   { passive: true })
  window.addEventListener('keydown',    onKeyDown)
  window.addEventListener('focusin',    onFocusIn)
  window.addEventListener('resize',     onResize)

  return () => {
    window.removeEventListener('wheel',      onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchend',   onTouchEnd)
    window.removeEventListener('keydown',    onKeyDown)
    window.removeEventListener('focusin',    onFocusIn)
    window.removeEventListener('resize',     onResize)
    clearTimeout(resizeTimer)
    // Kill any in-flight snap tween and reset transform so vertical mode starts clean.
    // (Mobile CSS forces transform: none !important, but desktop reduced-motion does not.)
    gsap.killTweensOf(main)
    gsap.set(main, { clearProps: 'transform' })
    isAnimating = false
  }
}

const applyMode = () => {
  const nextMode = detectMode()
  if (nextMode === currentMode) return
  if (teardownHorizontal) { teardownHorizontal(); teardownHorizontal = null }
  currentMode = nextMode
  document.documentElement.style.setProperty('--scroll-mode', nextMode)
  if (nextMode === 'horizontal') teardownHorizontal = enterHorizontal()
}

// ─── Init ─────────────────────────────────────────────────────────────────────
export const initScrollEffects = () => {
  applyMode()

  // Re-evaluate on viewport resize and on reduced-motion preference changes
  let modeTimer = null
  const onModeCheck = () => {
    clearTimeout(modeTimer)
    modeTimer = setTimeout(applyMode, 200)
  }
  window.addEventListener('resize', onModeCheck)
  const reducedMq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  reducedMq?.addEventListener?.('change', onModeCheck)

  return () => {
    if (teardownHorizontal) { teardownHorizontal(); teardownHorizontal = null }
    clearTimeout(modeTimer)
    window.removeEventListener('resize', onModeCheck)
    reducedMq?.removeEventListener?.('change', onModeCheck)
    currentMode = null
  }
}

// ─── Public ───────────────────────────────────────────────────────────────────
export const scrollToSection = (id) => {
  if ((currentMode ?? detectMode()) === 'vertical') {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return
  }
  const all   = Array.from(document.querySelectorAll('section[data-section]'))
  const index = all.findIndex((s) => s.id === id)
  if (index !== -1) goToIndex(index)
}

/** Same without the animation, for a page opened on one of its sections */
export const jumpToSection = (id) => {
  const el = document.getElementById(id)
  if (currentMode === 'horizontal') goToIndex(sectionEls.indexOf(el), 0)
  else el?.scrollIntoView({ behavior: 'instant', block: 'start' })
}

export const getCurrentSectionIndex = () => currentIndex