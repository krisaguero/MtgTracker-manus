import { useEffect, useRef, useState } from 'react';
import { Cloud, CloudDownload, CloudUpload, LogOut, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  backupWorkspaceToSupabase,
  completeSupabaseEmailLink,
  createSupabaseAccount,
  getSupabasePublicConfig,
  isSupabaseSyncOptedIn,
  loadSupabaseWorkspaceSession,
  requestSupabaseEmailCode,
  restoreWorkspaceFromSupabase,
  setSupabaseSyncOptIn,
  setSupabaseUserPassword,
  signInToSupabase,
  signOutFromSupabase,
  verifySupabaseEmailCode,
  type SupabaseWorkspaceSession,
} from '@/lib/supabaseWorkspaceSync';
import { createLocalWorkspaceBackup, restoreLocalWorkspaceBackup } from '@/lib/localWorkspace';
import { loadPrivatePrimaryInventory, type PrivateInventorySnapshot } from '@/lib/privateInventory';
import { saveOwnedCollection } from '@/lib/manaboxParser';
import { PrivateInventoryImport } from '@/components/PrivateInventoryImport';
import { notifyPrivateInventoryChanged } from '@/contexts/PrivateInventoryContext';
import { usePrivateInventory } from '@/contexts/PrivateInventoryContext';

interface SupabaseWorkspaceBackupProps {
  onWorkspaceChanged?: () => void;
  mode?: 'backup' | 'shelf';
  onPrivateInventorySnapshot?: (snapshot: PrivateInventorySnapshot | null) => void;
}

const config = getSupabasePublicConfig();

export function SupabaseWorkspaceBackup({ onWorkspaceChanged, mode = 'backup', onPrivateInventorySnapshot }: SupabaseWorkspaceBackupProps) {
  const shelfMode = mode === 'shelf';
  const { snapshot: sharedPrivateInventory, loading: sharedPrivateInventoryLoading, refresh: refreshSharedPrivateInventory } = usePrivateInventory();
  const [optedIn, setOptedIn] = useState(() => isSupabaseSyncOptedIn());
  const [session, setSession] = useState<SupabaseWorkspaceSession | null>(() => loadSupabaseWorkspaceSession());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMethod, setAuthMethod] = useState<'password' | 'email-code'>('password');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [inventoryPreview, setInventoryPreview] = useState<PrivateInventorySnapshot | null>(null);
  const emailLinkHandled = useRef(false);

  useEffect(() => {
    if (!config || emailLinkHandled.current || !window.location.hash) return;
    const hash = window.location.hash;
    if (!hash.includes('access_token=') && !hash.includes('refresh_token=') && !hash.includes('error=')) return;
    emailLinkHandled.current = true;
    setBusy(true);
    void completeSupabaseEmailLink(window.location.href, config).then((linkedSession) => {
      if (linkedSession) {
        setSession(linkedSession);
        notifyPrivateInventoryChanged();
        setStatus('Email sign-in complete. Your private inventory remains tied to this account.');
      }
    }).catch((error) => {
      setStatus(error instanceof Error ? error.message : 'Could not finish email sign-in. Request a new link.');
    }).finally(() => {
      window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
      setBusy(false);
    });
  }, []);

  async function previewPrimaryInventory() {
    if (!config) return;
    setBusy(true);
    if (!shelfMode) setInventoryPreview(null);
    try {
      const snapshot = shelfMode
        ? await refreshSharedPrivateInventory()
        : await loadPrivatePrimaryInventory(config);
      if (!snapshot) {
        onPrivateInventorySnapshot?.(null);
        setStatus('No complete private inventory snapshot is available for this signed-in account.');
        return;
      }
      if (!shelfMode) setInventoryPreview(snapshot);
      onPrivateInventorySnapshot?.(snapshot);
      setStatus(shelfMode
        ? `Private counts refreshed: ${snapshot.printingEntries.toLocaleString()} printing entries, ${snapshot.copies.toLocaleString()} copies.`
        : `Private inventory preview: ${snapshot.printingEntries.toLocaleString()} printing entries, ${snapshot.copies.toLocaleString()} copies. Nothing in this browser has changed.`);
    } catch {
      onPrivateInventorySnapshot?.(null);
      setStatus('Private inventory is unavailable. Sign in to the intended Supabase account and check the project configuration.');
    } finally { setBusy(false); }
  }

  function applyPrimaryInventory() {
    if (!inventoryPreview || !inventoryPreview.cards.length) return;
    if (!window.confirm('Replace this browser’s collection with the previewed private primary inventory? Export a local backup first. Existing local-only collection changes are replaced; decks and other workspace records stay unchanged.')) return;
    saveOwnedCollection(inventoryPreview.cards);
    onWorkspaceChanged?.();
    setInventoryPreview(null);
    setStatus('Primary inventory loaded into this browser. Changes remain local unless you explicitly back up. Source scans and provenance remain private in Supabase.');
  }

  async function handleOptInChange(enabled: boolean) {
    setStatus(null);
    setInventoryPreview(null);
    onPrivateInventorySnapshot?.(null);
    if (enabled) {
      setSupabaseSyncOptIn(true);
      setOptedIn(true);
      notifyPrivateInventoryChanged();
      setStatus('Optional cloud backup is enabled for this browser. Nothing uploads unless you choose Back up to cloud.');
      return;
    }
    await signOutFromSupabase(config);
    setSupabaseSyncOptIn(false);
    setOptedIn(false);
    setSession(null);
    notifyPrivateInventoryChanged();
    setPassword('');
    setOtpSent(false);
    setOtpCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setStatus('Cloud backup is off and this tab’s Supabase session was cleared. Any previously uploaded cloud copy remains in your Supabase account.');
  }

  async function handleAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;
    setBusy(true);
    setStatus(null);
    try {
      if (creatingAccount) {
        const created = await createSupabaseAccount(email, password, config);
        if (created) {
          setSession(created);
          notifyPrivateInventoryChanged();
          setPassword('');
          setStatus('Supabase account created and signed in. Your workspace is still local until you back it up.');
        } else {
          setPassword('');
          setStatus('Account request accepted. If email confirmation is enabled for your Supabase project, confirm the email, then sign in here.');
        }
      } else if (authMethod === 'email-code' && !otpSent) {
        const redirectTo = new URL(window.location.href);
        redirectTo.hash = '';
        await requestSupabaseEmailCode(email, redirectTo.toString(), config);
        setOtpSent(true);
        setStatus('If an account exists for this email, Supabase sent a sign-in code or link. No account is created by this request.');
      } else if (authMethod === 'email-code') {
        const signedIn = await verifySupabaseEmailCode(email, otpCode, config);
        setSession(signedIn);
        notifyPrivateInventoryChanged();
        setOtpCode('');
        setOtpSent(false);
        setStatus('Signed in to Supabase. No workspace data has been uploaded.');
      } else {
        const signedIn = await signInToSupabase(email, password, config);
        setSession(signedIn);
        notifyPrivateInventoryChanged();
        setPassword('');
        setStatus('Signed in to Supabase. No workspace data has been uploaded.');
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Supabase authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSetPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;
    if (newPassword !== confirmNewPassword) {
      setStatus('The new passwords do not match.');
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      await setSupabaseUserPassword(newPassword, config);
      setNewPassword('');
      setConfirmNewPassword('');
      setStatus('Password updated for this Supabase account.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not update the Supabase password.');
    } finally {
      setBusy(false);
    }
  }

  async function handleBackup() {
    if (!config) return;
    const confirmed = window.confirm('Back up this browser’s local collection and workspace to the signed-in Supabase account? This replaces that account’s previous single cloud backup.');
    if (!confirmed) return;
    setBusy(true);
    setStatus(null);
    try {
      const savedAt = await backupWorkspaceToSupabase(createLocalWorkspaceBackup(), config);
      setStatus(`Cloud backup saved at ${new Date(savedAt).toLocaleString()}.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Cloud backup failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore() {
    if (!config) return;
    const confirmed = window.confirm('Restore the saved Supabase backup by replacing this browser’s collection, set goals, collector wishlist and trade piles, Limited pools, Commander Passport, saved local decklists, duel inventories, saved 60-card themes, sideboards, and valuation history? This cannot be automatically undone; export a local backup first if needed.');
    if (!confirmed) return;
    setBusy(true);
    setStatus(null);
    try {
      const snapshot = await restoreWorkspaceFromSupabase(config);
      if (!snapshot) {
        setStatus('No cloud backup was found for this Supabase account. This browser was not changed.');
        return;
      }
      restoreLocalWorkspaceBackup(snapshot.backup);
      onWorkspaceChanged?.();
      setStatus(`Cloud backup from ${new Date(snapshot.updatedAt).toLocaleString()} restored to this browser.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Cloud restore failed. This browser was not changed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await signOutFromSupabase(config);
    setSession(null);
    setPassword('');
    setOtpSent(false);
    setOtpCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setInventoryPreview(null);
    onPrivateInventorySnapshot?.(null);
    notifyPrivateInventoryChanged();
    setStatus('Signed out of Supabase. The cloud backup itself was not deleted.');
  }

  const visibleInventory = shelfMode ? sharedPrivateInventory : inventoryPreview;

  return (
    <section className="mt-5 border-t border-border pt-4" aria-labelledby="supabase-backup-heading">
      <div className="flex items-start gap-3">
        <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
      <h3 id="supabase-backup-heading" tabIndex={-1} className="scroll-mt-4 text-sm font-semibold">{shelfMode ? 'Private inventory account & import' : 'Optional Supabase backup'}</h3>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">
            {shelfMode
              ? 'Sign in to the matching private Supabase account with a password or an emailed one-time code/link. You can set a password after signing in; CSV source files and holdings remain private to this account.'
              : 'Local-first and off by default. A transfer happens only when you press a backup or restore button. This uses a separate Supabase Auth account, not the app sign-in.'}
          </p>
        </div>
      </div>

      {!config ? (
        <div className="mt-3 border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
          Not configured in this app environment. A later setup requires <code>VITE_SUPABASE_URL</code>, a public <code>VITE_SUPABASE_ANON_KEY</code>, and the reviewed private-backup table migration. Do not use a service-role key in the browser.
        </div>
      ) : (
        <>
          <label className="mt-3 flex items-start gap-2 text-xs leading-relaxed">
            <input
              type="checkbox"
              checked={optedIn}
              onChange={(event) => void handleOptInChange(event.target.checked)}
              aria-label="Enable optional Supabase cloud backup"
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span><strong>{shelfMode ? 'Enable private inventory in this browser.' : 'I choose to enable optional cloud backup.'}</strong> {shelfMode ? 'Your inventory remains private to this Supabase account; signing in does not share it with pod members.' : 'My collection and workspace stay in this browser until I explicitly transfer them. Turning this off clears this tab’s session, but does not erase a cloud copy already saved.'}</span>
          </label>

          {optedIn && (
            <div className="mt-4 space-y-3 border border-border bg-background p-3 sm:p-4">
              {session ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs"><ShieldCheck className="h-4 w-4 text-emerald-600" /><span>Signed in to Supabase{session.user.email ? ` as ${session.user.email}` : ''}. No automatic sync is running.</span></div>
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleSignOut()} disabled={busy} className="min-h-10 gap-2"><LogOut className="h-4 w-4" /> Sign out</Button>
                </div>
              ) : (
                <form onSubmit={(event) => void handleAuth(event)} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                  <label className="grid gap-1 text-xs font-medium">Supabase account email
                    <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-10 border border-border bg-background px-3 text-sm" />
                  </label>
                  {creatingAccount || authMethod === 'password' ? (
                    <label className="grid gap-1 text-xs font-medium">{creatingAccount ? 'Choose a password' : 'Password'}
                      <input type="password" autoComplete={creatingAccount ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-10 border border-border bg-background px-3 text-sm" />
                    </label>
                  ) : otpSent ? (
                    <label className="grid gap-1 text-xs font-medium">Email sign-in code
                      <input type="text" inputMode="numeric" autoComplete="one-time-code" required value={otpCode} onChange={(event) => setOtpCode(event.target.value)} className="min-h-10 border border-border bg-background px-3 text-sm" />
                    </label>
                  ) : null}
                  <Button type="submit" disabled={busy} className="min-h-10">{busy ? 'Please wait…' : creatingAccount ? 'Create Supabase account' : authMethod === 'password' ? 'Sign in to Supabase' : otpSent ? 'Verify email code' : 'Email me a sign-in code'}</Button>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs sm:col-span-3">
                    {!creatingAccount && <button type="button" onClick={() => { setAuthMethod((value) => value === 'password' ? 'email-code' : 'password'); setOtpSent(false); setOtpCode(''); }} className="font-medium text-primary underline">{authMethod === 'password' ? 'Use an email code or link instead' : 'Use a password instead'}</button>}
                    {authMethod !== 'email-code' && <button type="button" onClick={() => { setCreatingAccount((value) => !value); setPassword(''); }} className="font-medium text-primary underline">{creatingAccount ? 'Already have a Supabase account? Sign in' : 'Need a separate Supabase account? Create one'}</button>}
                    {authMethod === 'email-code' && otpSent && <button type="button" onClick={() => { setOtpSent(false); setOtpCode(''); }} className="font-medium text-primary underline">Change email or request another code</button>}
                  </div>
                </form>
              )}

              {session && (
                <form onSubmit={(event) => void handleSetPassword(event)} className="grid gap-3 border-t border-border pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                  <label className="grid gap-1 text-xs font-medium">Set or change password
                    <input type="password" autoComplete="new-password" required minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="min-h-10 border border-border bg-background px-3 text-sm" />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">Confirm new password
                    <input type="password" autoComplete="new-password" required minLength={8} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} className="min-h-10 border border-border bg-background px-3 text-sm" />
                  </label>
                  <Button type="submit" variant="outline" disabled={busy} className="min-h-10">Set password</Button>
                </form>
              )}

              {session && (
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  {shelfMode ? (
                    <Button type="button" variant="outline" onClick={() => void previewPrimaryInventory()} disabled={busy} className="min-h-10 gap-2"><CloudDownload className="h-4 w-4" /> Refresh private counts</Button>
                  ) : <>
                    <Button type="button" variant="outline" onClick={() => void handleBackup()} disabled={busy} className="min-h-10 gap-2"><CloudUpload className="h-4 w-4" /> Back up to cloud</Button>
                    <Button type="button" variant="outline" onClick={() => void handleRestore()} disabled={busy} className="min-h-10 gap-2"><CloudDownload className="h-4 w-4" /> Restore from cloud</Button>
                    <Button type="button" variant="outline" onClick={() => void previewPrimaryInventory()} disabled={busy} className="min-h-10 gap-2"><CloudDownload className="h-4 w-4" /> Preview primary inventory</Button>
                  </>}
                  {shelfMode && <div className="w-full border border-primary/30 bg-primary/5 p-3 text-sm" role="status">
                    {visibleInventory
                      ? <><p><strong>{visibleInventory.printingEntries.toLocaleString()}</strong> unique printing entries · <strong>{visibleInventory.copies.toLocaleString()}</strong> total copies · <strong>{visibleInventory.cards.reduce((sum, card) => sum + Math.min(card.quantity, Math.max(0, card.tradeQuantity || 0)), 0).toLocaleString()}</strong> marked tradeable.</p><p className="mt-1 text-xs text-muted-foreground">Only these counts are shown here; raw CSV sources and per-card holdings stay in the private account.</p></>
                      : sharedPrivateInventoryLoading || busy ? 'Loading private inventory counts…' : 'No complete private inventory is loaded yet. Import the reviewed ManaBox and Deckbox CSVs below.'}
                  </div>}
                  {!shelfMode && inventoryPreview && <div className="w-full border border-primary/30 bg-primary/5 p-3 text-sm">
                    <p>{inventoryPreview.printingEntries.toLocaleString()} printing entries · {inventoryPreview.copies.toLocaleString()} copies. Overlapping scans use conservative maximum counts, not added counts. Unlisted cards are unknown, not necessarily unowned.</p>
                    <p className="mt-2 text-xs text-muted-foreground">This replaces this browser’s collection only. Shared browsers retain local records after sign-out; export or clear local data when appropriate.</p>
                    <Button type="button" onClick={applyPrimaryInventory} disabled={busy || !inventoryPreview.cards.length} className="mt-3">Use as this browser’s collection</Button>
                  </div>}
                </div>
              )}
            </div>
          )}
          <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-muted-foreground">Backups are protected by per-user row-level security. The sign-in session is stored in this tab only; the backup excludes passwords, tokens, and API keys. Disconnecting leaves any cloud copy intact.</p>
          {config && optedIn && session && <PrivateInventoryImport config={config} onUploaded={() => void previewPrimaryInventory()} />}
        </>
      )}
      {status && <p role="status" className="mt-3 border border-primary/30 bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground">{status}</p>}
    </section>
  );
}
