import { useState, useEffect } from 'react'

export const useContrast = () => {
  const [isActive, setIsActive] = useState(() => localStorage.getItem('contrast-mode') === 'true')

  useEffect(() => {
    document.body.classList.toggle('aaa-contrast', isActive)
  }, [isActive])

  const toggle = () => {
    localStorage.setItem('contrast-mode', String(!isActive))
    setIsActive(!isActive)
  }

  return { isActive, toggle }
}
