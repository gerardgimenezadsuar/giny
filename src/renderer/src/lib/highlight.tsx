import type { ReactNode } from 'react'

export const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const highlightQueryInText = (
  text: string,
  query: string
) => {
  const q = query.trim()
  if (!q) return text

  try {
    const regex = new RegExp(escapeRegExp(q), 'gi')
    const matches = text.match(regex)

    if (!matches) return text

    const parts = text.split(regex)
    const nodes: ReactNode[] = []

    parts.forEach((part, index) => {
      nodes.push(part)
      const match = matches[index]
      if (match) {
        nodes.push(
          <span
            key={index}
            className="bg-yellow-200 underline decoration-yellow-500 decoration-2"
          >
            {match}
          </span>
        )
      }
    })

    return nodes
  } catch {
    return text
  }
}
