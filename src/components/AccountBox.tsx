import { useState } from 'react';
import type { Account, AccountInfo } from '../account';

const STATUS: Record<AccountInfo['status'], string> = {
  off: 'ანგარიშები ჯერ ჩართული არ არის. პროგრესი ინახება ამ მოწყობილობაზე.',
  'signed-out': 'შედი ელფოსტით, რომ პროგრესი ყველა მოწყობილობაზე ხელმისაწვდომი იყოს.',
  syncing: 'სინქრონიზაცია…',
  synced: 'პროგრესი სინქრონიზებულია.',
  error: 'სინქრონიზაცია ვერ მოხერხდა. პროგრესი დროებით ამ მოწყობილობაზე ინახება.',
};

export default function AccountBox({ acc, account, compact }: { acc: AccountInfo; account: Account | null; compact?: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (acc.status === 'off') return compact ? null : <p className="mut">{STATUS.off}</p>;

  if (acc.email) return <div className="acct">
    <p><span className="mut">შესული ხარ:</span> <b>{acc.email}</b></p>
    <p className="mut small">{STATUS[acc.status]}</p>
    {acc.status === 'error' && acc.detail && <p className="mut small" style={{ opacity: .7, wordBreak: 'break-word' }}>ტექნიკური მიზეზი: {acc.detail}</p>}
    <button className="btn quiet sm" onClick={() => account?.signOut()}>გამოსვლა</button>
  </div>;

  if (sent) return <div className="acct"><p><b>შესვლის ბმული გაიგზავნა.</b></p><p className="mut small">შეამოწმე ელფოსტა ({email}) და გახსენი ბმული ამავე მოწყობილობაზე. თუ წერილი არ ჩანს, შეამოწმე „სპამის“ საქაღალდეც.</p>
    <button className="btn quiet sm" onClick={() => setSent(false)}>სხვა ელფოსტა</button></div>;

  return <form className="acct" onSubmit={async e => {
    e.preventDefault(); if (!/^\S+@\S+\.\S+$/.test(email)) { setErr('შეიყვანე სწორი ელფოსტა'); return; }
    setBusy(true); setErr(''); const r = await account?.signIn(email.trim()); setBusy(false);
    if (r) setErr('ბმული ვერ გაიგზავნა: ' + r); else setSent(true);
  }}>
    {!compact && <p className="mut small">{STATUS['signed-out']}</p>}
    <div className="acct-row">
      <input type="email" className="search" placeholder="შენი ელფოსტა" value={email} onChange={e => setEmail(e.target.value)} aria-label="ელფოსტა" autoComplete="email" />
      <button className="btn sm" disabled={busy}>{busy ? 'იგზავნება…' : 'შესვლის ბმული'}</button>
    </div>
    {err && <p className="err small">{err}</p>}
    <p className="mut small">პაროლი არ დაგჭირდება: ელფოსტაზე მიიღებ შესვლის ბმულს.</p>
  </form>;
}
