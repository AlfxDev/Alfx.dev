import { Fragment } from 'react'

/** "texto **resaltado** texto" → texto con <strong>. */
export function Highlighted({ text }: { text: string }) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))
}
