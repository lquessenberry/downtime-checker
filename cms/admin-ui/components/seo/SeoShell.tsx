'use client';
import type { ReactNode } from 'react';

const TABS = [
  ['', 'Dashboard', '/admin/reports/gs-seo'],
  ['keywords/', 'Keywords', '/admin/reports/gs-seo/keywords'],
  ['ranks/', 'Ranks', '/admin/reports/gs-seo/ranks'],
  ['audit/', 'Audit', '/admin/reports/gs-seo/audit'],
  ['scores/', 'Content scores', '/node/1/seo'],
  ['links/', 'Links', '/admin/reports/gs-seo/links'],
  ['ppc/', 'PPC planner', '/admin/reports/gs-seo/ppc'],
] as const;

export default function SeoShell({ active, title, children, base }: { active: string; title: string; children: ReactNode; base?: string }) {
  const twig = base ?? TABS.find((t) => t[0] === active)?.[2] ?? '/admin/reports/gs-seo';
  return (
    <main className="wrap theme-plain seo">
      <header className="top">
        <div>
          <p className="top__kicker">Global Status · SEO toolkit</p>
          <h1 className="title">{title}</h1>
        </div>
        <div className="top__right"><a className="link" href={twig}>Plain Drupal view</a></div>
      </header>
      <nav className="seo-tabs" aria-label="SEO sections">
        {TABS.map(([path, label]) => (
          <a key={path} href={`/admin-ui/seo/${path}`} aria-current={path === active ? 'page' : undefined} className={path === active ? 'is-active' : ''}>{label}</a>
        ))}
      </nav>
      {children}
    </main>
  );
}

export function Loading() { return <p className="loading">Loading…</p>; }
export function Err({ message }: { message: string }) { return <p className="alert alert--err" role="alert">{message}</p>; }
