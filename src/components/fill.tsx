import { Fragment } from 'react'

export function fillPlaceholders(text: string, parts: Record<string, React.ReactNode>): React.ReactNode {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1]
    return <Fragment key={i}>{key ? parts[key] : part}</Fragment>
  })
}
