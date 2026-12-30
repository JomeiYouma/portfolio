import { useEffect, useRef } from 'react'

/**
 * The list of rooms. On a narrow window it scrolls sideways: the current room
 * is kept in view, and an edge fades while there is more behind it.
 */
const RoomNav = ({ rooms, current, onSelect, roomNumber, label }) => {
  const navRef = useRef(null)

  useEffect(() => {
    const nav = navRef.current
    const update = () => {
      nav.classList.toggle('has-before', nav.scrollLeft > 1)
      nav.classList.toggle('has-after', nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1)
    }
    nav.addEventListener('scroll', update, { passive: true })
    // Also fires once on observe, and when the font or the language changes the width
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    observer.observe(nav.firstElementChild)
    return () => {
      nav.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [])

  // scrollLeft and not scrollIntoView, which would also move the page
  useEffect(() => {
    const nav = navRef.current
    const button = nav.querySelector('[aria-current]')
    if (!button) return
    const offset = button.getBoundingClientRect().left - nav.getBoundingClientRect().left
    nav.scrollLeft += offset - (nav.clientWidth - button.offsetWidth) / 2
  }, [current])

  return (
    <nav className="ga-nav" aria-label={label} ref={navRef}>
      <ol>
        {rooms.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={item.index === current ? 'location' : undefined}
              onClick={() => onSelect(item.index)}
            >
              <span className="ga-nav-num" aria-hidden="true">{roomNumber(item.index)}</span>
              {item.label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default RoomNav
