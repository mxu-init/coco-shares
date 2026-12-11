import { Fragment } from 'react'

const BOLD_PATTERN = /\*\*(.+?)\*\*/g

const isBoldPart = (partIndex) => partIndex % 2 === 1

function FormattedText({ text }) {
  return text
    .split(BOLD_PATTERN)
    .map((part, partIndex) =>
      isBoldPart(partIndex) ? <strong key={partIndex}>{part}</strong> : <Fragment key={partIndex}>{part}</Fragment>,
    )
}

export default FormattedText
