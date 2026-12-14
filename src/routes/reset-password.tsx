import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { PageHero } from '@/components/SiteChrome';
import { PasswordInput } from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/reset-password')({
  staticData: { sitemap: false }, head: () => ({ meta: [{ title: 'Reset Password | Chartered Platinum Cargo' }, { name: 'description', content: 'Choose a new password.' }, { name: 'robots', content: 'noindex' }] }), component: Reset });

function Reset() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return <><PageHero eyebrow="Password" title="Choose a new password." text="Enter a new password for your account." /><section className="mx-auto max-w-lg px-4 py-12"><div className="glass rounded-md p-6 sm:p-8"><form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setMessage(''); const f = new FormData(e.currentTarget); const password = String(f.get('password')); if (password !== String(f.get('confirm'))) { setMessage('Passwords do not match.'); setBusy(false); return; } const { error } = await supabase.auth.updateUser({ password }); setBusy(false); if (error) setMessage('Could not update password. Open the link from your email again.'); else await navigate({ to: '/admin', replace: true }); }}>
    <label className="block text-sm">New password<PasswordInput name="password" autoComplete="new-password" minLength={8} required /></label>
    <label className="block text-sm">Confirm password<PasswordInput name="confirm" autoComplete="new-password" minLength={8} required /></label>
    <Button disabled={busy} className="h-12 w-full">{busy ? 'Please wait…' : 'Save new password'}</Button></form><p role="status" className="mt-4 text-sm">{message}</p></div></section></>;
}
