import sections from '../data/sections.json'

// The section named by the address the visitor arrived with (…/#projects). The
// browser cannot scroll to it itself: the page is rendered after it has looked.
let index = typeof window === 'undefined'
  ? 0
  : Math.max(0, sections.findIndex((section) => section.id === window.location.hash.slice(1)))

/** Index of that section, 0 when there is none */
export const getDeepLink = () => index

/** For theme switches: only the first theme shown opens on that section */
export const forgetDeepLink = () => { index = 0 }
