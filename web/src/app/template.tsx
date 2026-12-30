import type { ReactNode } from 'react'

/** Remounts on each navigation, so every new page eases in. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="appear">{children}</div>
}
