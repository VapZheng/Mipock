import type { ReactNode } from 'react'

export function Modal({
  title,
  children,
  actions,
}: {
  title: string
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal">
        <h2>{title}</h2>
        <div>{children}</div>
        <div className="modal-actions">{actions}</div>
      </div>
    </div>
  )
}
