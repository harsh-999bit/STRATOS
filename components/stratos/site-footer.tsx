import { StratosLogo } from './stratos-logo'
import { NAV_LINKS } from './nav-links'

export function SiteFooter() {
  return (
    <footer className="relative border-t border-border bg-background/70 px-6 py-12 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3">
          <StratosLogo />
          <p className="text-sm text-muted-foreground">Intelligence Above Infrastructure.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-8 gap-y-3">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-sm text-muted-foreground">{`© ${new Date().getFullYear()} STRATOS`}</p>
      </div>
    </footer>
  )
}
