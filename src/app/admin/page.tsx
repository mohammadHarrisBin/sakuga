import type { CSSProperties } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ExternalLink, Flag, RotateCcw, Scale, Search, Shield, ShieldAlert, UserCheck, Users, UserX, XCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { requireAdmin } from "@/lib/auth";
import { listReports, listTakedowns } from "@/lib/episodes";
import { toHeaderUser } from "@/lib/header-user";
import { formatDate } from "@/lib/utils";
import { auditActionLabel, listAdminUsers, listAuditLog, normalizeUserQuery } from "@/lib/admin";
import {
  resolveReportAction,
  resolveTakedownAction,
  restoreEpisodeAction,
  setUserSuspendedAction,
  takeDownEpisodeAction,
} from "@/app/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Reports & takedowns", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const userQuery = normalizeUserQuery(sp.q);
  const users = listAdminUsers(userQuery);
  const auditLog = listAuditLog(8);
  const reports = listReports();
  const takedowns = listTakedowns();
  const openReports = reports.filter((r) => r.status === "open");
  const closedReports = reports.filter((r) => r.status !== "open");
  const openTakedowns = takedowns.filter((t) => t.status === "open");
  const closedTakedowns = takedowns.filter((t) => t.status !== "open");
  const style = { "--accent": "#e11d48", "--accent-2": "#8b5cf6" } as CSSProperties;

  return (
    <div className="page-glow min-h-screen" style={style}>
      <Header user={toHeaderUser(admin)} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2 flex items-center gap-2"><Shield className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" /> Admin-lite · Trust &amp; safety</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Reports &amp; <span className="font-brush font-normal text-rose-300">takedowns.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/55">
              Review what fans and rights holders flag. Taking an episode down hides it from the public, blocks playback,
              stops the creator from republishing it, and resolves its open reports.
            </p>
          </div>
          <span className="badge badge-soft px-3 py-2">Signed in as {admin.email}</span>
        </div>

        <section className="mt-8 grid grid-cols-3 gap-2.5 sm:gap-4" aria-label="Moderation summary">
          <div className="card flex items-center gap-3.5 p-3.5 sm:p-5">
            <span className="hidden h-11 w-11 place-items-center rounded-2xl bg-rose-500/15 text-rose-200 sm:grid"><Flag className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            <div>
              <p className="text-2xl font-extrabold text-white">{openReports.length}</p>
              <p className="text-[11px] font-semibold leading-snug text-white/45 sm:text-xs">Open episode reports</p>
            </div>
          </div>
          <div className="card flex items-center gap-3.5 p-3.5 sm:p-5">
            <span className="hidden h-11 w-11 place-items-center rounded-2xl bg-amber-400/15 text-amber-200 sm:grid"><Scale className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            <div>
              <p className="text-2xl font-extrabold text-white">{openTakedowns.length}</p>
              <p className="text-[11px] font-semibold leading-snug text-white/45 sm:text-xs">Open takedown requests</p>
            </div>
          </div>
          <div className="card flex items-center gap-3.5 p-3.5 sm:p-5">
            <span className="hidden h-11 w-11 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-200 sm:grid"><CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" /></span>
            <div>
              <p className="text-2xl font-extrabold text-white">{closedReports.length + closedTakedowns.length}</p>
              <p className="text-[11px] font-semibold leading-snug text-white/45 sm:text-xs">Closed items</p>
            </div>
          </div>
        </section>

        {/* Users and account controls */}
        <section className="mt-12 scroll-mt-24" aria-labelledby="admin-users-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-1.5">Accounts</p>
              <h2 id="admin-users-heading" className="text-2xl font-extrabold tracking-tight text-white">Users</h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-white/50">
                Search by name or email. Suspending an account signs it out everywhere, blocks login and checkout, and shows
                an unavailable page on its public channel. Every change is logged below.
              </p>
            </div>
            <span className="text-xs font-semibold text-white/40">{users.length} {users.length === 1 ? "user" : "users"}</span>
          </div>

          <form method="get" action="/admin" role="search" className="mb-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="user-search" className="sr-only">
              Search users by name or email
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" aria-hidden="true" />
              <input
                id="user-search"
                name="q"
                type="search"
                defaultValue={userQuery}
                maxLength={80}
                placeholder="Search by name or email"
                className="field pl-10"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary btn-sm px-5">
                Search
              </button>
              {userQuery && (
                <Link href="/admin#admin-users-heading" className="btn btn-ghost btn-sm">
                  Clear
                </Link>
              )}
            </div>
          </form>

          {users.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.05] text-white/50"><Users className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 text-base font-extrabold text-white">No users match “{userQuery}”</h3>
              <p className="mt-1.5 max-w-md text-sm text-white/45">Try a different name or email, or clear the search.</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/40">
                      <th scope="col" className="px-5 py-3.5">User</th>
                      <th scope="col" className="px-4 py-3.5">Role</th>
                      <th scope="col" className="px-4 py-3.5">Joined</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Episodes</th>
                      <th scope="col" className="px-4 py-3.5 text-right">Purchases</th>
                      <th scope="col" className="px-4 py-3.5">Status</th>
                      <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {users.map((u) => {
                      const protectedAccount = u.id === admin.id || u.role === "admin";
                      return (
                        <tr key={u.id} className="transition hover:bg-white/[0.025]" data-user-id={u.id}>
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-white">{u.displayName}</p>
                            <p className="mt-0.5 break-all text-xs text-white/45">{u.email}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`badge ${u.role === "admin" ? "border border-rose-400/30 bg-rose-500/15 text-rose-100" : "badge-soft"}`}>
                              {u.role === "admin" ? "Admin" : "Viewer"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-white/55">{formatDate(u.createdAt)}</td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-white/80">{u.episodeCount}</td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-white/80">{u.purchaseCount}</td>
                          <td className="px-4 py-3.5">
                            {u.suspendedAt ? (
                              <span className="badge border border-rose-400/30 bg-rose-500/15 text-rose-100">Suspended</span>
                            ) : (
                              <span className="badge border border-emerald-300/25 bg-emerald-400/15 text-emerald-200">Active</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {protectedAccount ? (
                              <span className="text-[11px] font-semibold text-white/35">Protected account</span>
                            ) : (
                              <form action={setUserSuspendedAction} className="inline-flex">
                                <input type="hidden" name="userId" value={u.id} />
                                <input type="hidden" name="suspend" value={u.suspendedAt ? "0" : "1"} />
                                <button
                                  type="submit"
                                  aria-label={`${u.suspendedAt ? "Unsuspend" : "Suspend"} ${u.displayName}`}
                                  className={u.suspendedAt ? "btn btn-ghost btn-sm" : "btn btn-danger btn-sm"}
                                >
                                  {u.suspendedAt ? (
                                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                  {u.suspendedAt ? "Unsuspend" : "Suspend"}
                                </button>
                              </form>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-white/10 px-5 py-3 text-[11px] text-white/35 sm:hidden">Swipe sideways to see all columns →</p>
            </div>
          )}
        </section>

        {/* Open reports */}
        <section className="mt-12" aria-labelledby="open-reports-heading">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-1.5">Queue</p>
              <h2 id="open-reports-heading" className="text-2xl font-extrabold tracking-tight text-white">Open reports</h2>
            </div>
            <span className="text-xs font-semibold text-white/40">{openReports.length} open</span>
          </div>

          {openReports.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-12 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/12 text-emerald-300"><CheckCircle2 className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 text-lg font-extrabold text-white">The report queue is clear</h3>
              <p className="mt-1.5 max-w-md text-sm text-white/45">New reports from the Report button on episode pages will land here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {openReports.map((report) => (
                <article key={report.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="badge border border-rose-400/30 bg-rose-500/15 text-rose-100"><AlertTriangle className="h-3 w-3" aria-hidden="true" /> {report.reason}</span>
                        <span className={`badge ${report.episodeStatus === "published" ? "badge-soft" : "border border-rose-400/30 bg-rose-500/15 text-rose-200"}`}>
                          Episode: {report.episodeStatus}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-lg font-extrabold leading-tight text-white">{report.episodeTitle}</h3>
                      <p className="mt-0.5 text-xs font-semibold text-white/45">
                        {report.showTitle} · {report.channelName} · Reported {formatDate(report.createdAt)}
                        {report.reporterEmail ? ` · by ${report.reporterEmail}` : " · anonymous"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {report.episodeStatus === "published" && (
                        <Link href={`/watch/${report.episodeId}`} className="btn btn-ghost btn-sm">
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> View episode
                        </Link>
                      )}
                      <Link href={`/c/${report.channelSlug}`} className="btn btn-ghost btn-sm">Creator channel</Link>
                    </div>
                  </div>

                  {report.details && (
                    <p className="mt-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-sm leading-relaxed text-white/65">
                      “{report.details}”
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
                    {report.episodeStatus === "published" ? (
                      <form action={takeDownEpisodeAction}>
                        <input type="hidden" name="episodeId" value={report.episodeId} />
                        <button type="submit" className="btn btn-danger btn-sm">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Take down episode
                        </button>
                      </form>
                    ) : report.episodeStatus === "removed" ? (
                      <form action={restoreEpisodeAction}>
                        <input type="hidden" name="episodeId" value={report.episodeId} />
                        <button type="submit" className="btn btn-ghost btn-sm">
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Restore episode
                        </button>
                      </form>
                    ) : (
                      <span className="text-xs text-white/40">Episode is deleted; no further action needed.</span>
                    )}
                    <form action={resolveReportAction}>
                      <input type="hidden" name="reportId" value={report.id} />
                      <input type="hidden" name="resolution" value="dismissed" />
                      <button type="submit" className="btn btn-ghost btn-sm">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Dismiss report
                      </button>
                    </form>
                    <span className="text-[11px] text-white/35">Taking down the episode resolves every open report on it.</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Takedown requests */}
        <section className="mt-12" aria-labelledby="takedowns-heading">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-1.5">Rights holders</p>
              <h2 id="takedowns-heading" className="text-2xl font-extrabold tracking-tight text-white">Takedown requests</h2>
            </div>
            <span className="text-xs font-semibold text-white/40">{openTakedowns.length} open</span>
          </div>

          {openTakedowns.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.05] text-white/50"><Scale className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-3 text-base font-extrabold text-white">No open takedown requests</h3>
              <p className="mt-1.5 max-w-md text-sm text-white/45">Requests sent through the takedown form appear here with the claimant&apos;s details.</p>
              <Link href="/takedown" className="mt-4 text-xs font-bold text-rose-200 underline underline-offset-4 hover:text-white">Open the public takedown form</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {openTakedowns.map((t) => (
                <article key={t.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="badge border border-amber-300/25 bg-amber-400/10 text-amber-100"><Scale className="h-3 w-3" aria-hidden="true" /> Takedown request</span>
                      <h3 className="mt-2.5 text-lg font-extrabold text-white">{t.workTitle}</h3>
                      <p className="mt-0.5 text-xs font-semibold text-white/45">
                        {t.name} · {t.email} · {formatDate(t.createdAt)}
                      </p>
                    </div>
                    <div className="max-w-full rounded-xl border border-white/10 bg-black/25 px-3.5 py-2 text-xs text-white/65">
                      <span className="font-bold text-white/40">Reported content: </span>{t.contentUrl}
                    </div>
                  </div>
                  <p className="mt-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-3 text-sm leading-relaxed text-white/65">{t.description}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
                    <form action={resolveTakedownAction}>
                      <input type="hidden" name="takedownId" value={t.id} />
                      <input type="hidden" name="resolution" value="resolved" />
                      <button type="submit" className="btn btn-primary btn-sm"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Mark resolved</button>
                    </form>
                    <form action={resolveTakedownAction}>
                      <input type="hidden" name="takedownId" value={t.id} />
                      <input type="hidden" name="resolution" value="rejected" />
                      <button type="submit" className="btn btn-ghost btn-sm"><XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Reject request</button>
                    </form>
                    <span className="text-[11px] text-white/35">Find the Sakuga link above, then take down the episode in the reports queue if needed.</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Admin action log */}
        {auditLog.length > 0 && (
          <section className="mt-12" aria-labelledby="admin-audit-heading">
            <div className="mb-5">
              <p className="eyebrow mb-1.5">History</p>
              <h2 id="admin-audit-heading" className="text-2xl font-extrabold tracking-tight text-white">Admin action log</h2>
              <p className="mt-1.5 text-sm text-white/45">The latest suspensions, restores, and take-downs, with the admin who made each change.</p>
            </div>
            <div className="card divide-y divide-white/[0.06] overflow-hidden">
              {auditLog.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <p className="font-bold text-white/80">{auditActionLabel(entry.action)}</p>
                    <p className="mt-0.5 text-xs text-white/45">{entry.detail || entry.targetEmail || entry.targetUserId || "—"}</p>
                    <p className="mt-0.5 text-[11px] text-white/35">by {entry.adminName} ({entry.adminEmail})</p>
                  </div>
                  <span className="shrink-0 text-xs text-white/40">{formatDate(entry.createdAt)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Closed history */}
        {(closedReports.length > 0 || closedTakedowns.length > 0) && (
          <section className="mt-12" aria-labelledby="closed-heading">
            <div className="mb-5">
              <p className="eyebrow mb-1.5">History</p>
              <h2 id="closed-heading" className="text-2xl font-extrabold tracking-tight text-white">Recently closed</h2>
            </div>
            <div className="card divide-y divide-white/[0.06] overflow-hidden">
              {closedReports.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-white/80">{r.episodeTitle} <span className="font-normal text-white/40">· {r.showTitle}</span></p>
                    <p className="mt-0.5 text-xs text-white/40">Report: {r.reason} · resolved {formatDate(r.resolvedAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="badge badge-soft">{r.status}</span>
                    <span className="badge badge-soft">episode: {r.episodeStatus}</span>
                    {r.episodeStatus === "removed" && (
                      <form action={restoreEpisodeAction}>
                        <input type="hidden" name="episodeId" value={r.episodeId} />
                        <button type="submit" className="btn btn-ghost btn-sm"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Restore</button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
              {closedTakedowns.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-white/80">{t.workTitle} <span className="font-normal text-white/40">· {t.name}</span></p>
                    <p className="mt-0.5 text-xs text-white/40">Takedown request · closed {formatDate(t.resolvedAt)}</p>
                  </div>
                  <span className="badge badge-soft">{t.status}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
