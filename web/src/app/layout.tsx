import type { Metadata } from 'next'
import { Inter, Sora } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@/components/Icons'
import { ThemeToggle } from '@/components/ThemeToggle'
import { CONTACT_URL } from '@/lib/config'
import { messages as m } from '@/lib/i18n'
import { themeScript } from '@/lib/theme'
import './globals.css'

// Downloaded at build time and served from this site, so visitors contact no font service.
const body = Inter({ subsets: ['latin'], variable: '--font-body' })
const heading = Sora({ subsets: ['latin'], variable: '--font-heading' })

export const metadata: Metadata = { title: { default: m.brand, template: `%s · ${m.brand}` }, description: m.description }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script sets data-theme before React loads, so the attribute differs on purpose.
    <html lang="en" data-scroll-behavior="smooth" className={`${body.variable} ${heading.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      {/* Extensions such as ColorZilla add attributes to body before React loads. This covers body only, not its children. */}
      <body className="flex min-h-screen flex-col font-sans antialiased" suppressHydrationWarning>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:rounded-lg focus:bg-brand focus:p-3 focus:text-on-brand">{m.skip}</a>
        <aside className="border-b border-line bg-soft px-4 py-2 text-center text-xs sm:text-sm">
          {m.demo} <a href={CONTACT_URL} className="font-bold underline">{m.demoLink}</a>
        </aside>
        <header className="border-b border-line bg-surface">
          <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3">
            <Link href="/" className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight">
              <Logo />{m.brand}
            </Link>
            <nav className="flex flex-wrap items-center gap-5 text-sm font-semibold">
              <Link href="/" className="hover:text-brand">{m.nav.search}</Link>
              <Link href="/manage" className="hover:text-brand">{m.nav.manage}</Link>
              <ThemeToggle />
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1 pb-16">{children}</main>
        <footer className="border-t border-line py-8 text-sm text-muted">
          <div className="wrap flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2"><Logo className="size-6" />{m.tagline}</p>
            <a href={CONTACT_URL} className="underline">{m.demoLink}</a>
          </div>
        </footer>
      </body>
    </html>
  )
}
