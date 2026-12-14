import { useState, useEffect } from 'react'

const readStoredMode = () => localStorage.getItem('contrast-mode') === 'true'

export const useContrast = () => {
  const [isActive, setIsActive] = useState(readStoredMode)

  // The high-contrast stylesheet is scoped on this body class
  useEffect(() => {
    document.body.classList.toggle('aaa-contrast', isActive)
  }, [isActive])

  const toggle = () => {
    const newMode = !isActive
    setIsActive(newMode)
    localStorage.setItem('contrast-mode', newMode.toString())
  }

  return { isActive, toggle }
}
