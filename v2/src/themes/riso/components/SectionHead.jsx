import { Fragment } from 'react'

// French sets a space before ? ! : ; — keep it from stranding the mark at the
// start of a line, and keep hyphenated words in one piece, since these titles
// are set large enough to wrap.
const typeset = (title) =>
  title
    .replace(/ ([?!:;])/g, '\u00a0$1')
    .split(' ')
    .map((word, i) => (
      // The space stays outside the unbreakable span, or the line could not break before it
      <Fragment key={i}>
        {i > 0 && ' '}
        <span className={word.includes('-') ? 'rz-nowrap' : undefined}>{word}</span>
      </Fragment>
    ))

/**
 * Section opener: a dithered ink band that dissolves into the paper, then the
 * section number, its label and its poster title.
 */
const SectionHead = ({ number, eyebrow, title, titleId }) => (
  <>
    <div className="rz-band" aria-hidden="true" />
    <header className="rz-head rz-wrap" data-rz-reveal>
      <span className="rz-head-num" aria-hidden="true">{number}</span>
      <p className="rz-eyebrow">{eyebrow}</p>
      <h2 id={titleId} className="rz-title">{typeset(title)}</h2>
    </header>
  </>
)

export default SectionHead
