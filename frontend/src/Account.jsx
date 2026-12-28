import Avatar from './Avatar.jsx'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from './supabase.js'
import { t, setPref, usePrefs } from './prefs.js'

const Row = ({ title, text, children }) => (
  <div className="grid gap-4 border-b border-[#e4e7ec] py-6 last:border-0 md:grid-cols-[220px_1fr]">
    <div><h2 className="font-bold">{title}</h2><p className="text-sm text-[#667085]">{text}</p></div>
    <div>{children}</div>
  </div>
)

export default function Account() {
  const [session, setSession] = useState(null)
  const prefs = usePrefs()
  const [signup, setSignup] = useState(() => window.location.search.includes('signup'))
  const [show, setShow] = useState(false)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [section, setSection] = useState('Profile')

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const redirect = `${window.location.origin}/account`

  async function submit(e) {
    e.preventDefault()
    const password = new FormData(e.target).get('password')
    const { error } = signup
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
      : await supabase.auth.signInWithPassword({ email, password })
    setMessage(error ? error.message : signup ? 'Check your email to confirm your account.' : '')
  }

  async function forgot() {
    if (!email) return setMessage('Type your email first.')
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect })
    setMessage(error ? error.message : 'If an account exists, a reset link is on its way.')
  }

  async function changePassword(e) {
    e.preventDefault()
    const form = e.target
    const { error } = await supabase.auth.updateUser({ password: new FormData(form).get('password') })
    setMessage(error ? error.message : 'Password changed.')
    if (!error) form.reset()
  }

  async function download() {
    const result = {}
    for (const table of ['periods', 'checkins', 'symptoms', 'logs', 'goals', 'health_profile']) {
      const { data, error } = await supabase.from(table).select('*')
      if (error) return setMessage(`${table}: ${error.message}`)
      result[table] = data
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }))
    link.download = 'my-pcos-data.json'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } })
    if (error) setMessage(error.message)
  }

  async function saveName(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ data: { full_name: new FormData(e.target).get('name') } })
    setMessage(error ? error.message : 'Name saved.')
  }

  async function removeData(account) {
    const word = window.prompt(`This cannot be undone. Type DELETE to ${account ? 'delete your account' : 'erase your records'}.`)
    if (word !== 'DELETE') return
    if (account) {
      await supabase.storage.from('avatars').remove([`${session.user.id}/avatar`])
      const { error } = await supabase.rpc('delete_my_account')
      if (error) return setMessage(error.message)
      return supabase.auth.signOut({ scope: 'local' })
    }
    for (const table of ['periods', 'checkins', 'symptoms', 'logs', 'goals', 'health_profile']) {
      const { error } = await supabase.from(table).delete().eq('user_id', session.user.id)
      if (error) return setMessage(`${table}: ${error.message}`)
    }
    setMessage('Your records were erased.')
  }

  if (session) {
    const plain = '!border-0 !p-0 !shadow-none !grid-cols-1'
    const user = session.user
    const display = user.user_metadata.full_name || user.email.split('@')[0]
    return (
      <main className="mx-auto max-w-4xl p-5">
        <div className="overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
          <div className="h-28 bg-gradient-to-r from-[#0b1530] via-[#1d4ed8] to-[#7aa2f7]" />
          <div className="px-6 pb-4">
            <span className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-[#1d4ed8] relative overflow-hidden text-3xl font-bold uppercase text-white"><Avatar tile={display[0]} /></span>
            <h1 className="mt-3 text-2xl font-bold">{display}</h1>
            <p className="break-all text-[#667085]">{user.email}</p>
          </div>
          <nav className="flex gap-6 overflow-x-auto border-t border-[#e4e7ec] px-6">
            {['Profile', 'Preferences', 'Security', 'Privacy and data'].map((name) => (
              <button key={name} onClick={() => { setSection(name); setMessage('') }}
                className={`plain whitespace-nowrap border-b-2 py-3 font-semibold ${section === name ? 'border-[#1d4ed8] text-[#1d4ed8]' : 'border-transparent text-[#667085]'}`}>{t(prefs.lang, name)}</button>
            ))}
          </nav>
        </div>

        <p role="status" className="my-3 font-semibold">{message}</p>
        <div className="rounded-2xl border border-[#e4e7ec] bg-white px-6">
          {section === 'Profile' && (
            <>
              <Row title="Photo" text="Under 2 MB."><div className="inline-block rounded-xl bg-[#0f1b33] px-6 pt-3 text-white"><Avatar /></div></Row>
              <Row title="Display name" text="Shown on your settings page.">
                <form onSubmit={saveName} className={`grid max-w-sm gap-3 ${plain}`}>
                  <input name="name" aria-label="Display name" maxLength={60} required defaultValue={user.user_metadata.full_name ?? ''} />
                  <button className="justify-self-start">Save changes</button>
                </form>
              </Row>
            </>
          )}
          {section === 'Preferences' && (
            <>
              {[['dark', 'Dark mode'], ['large', 'Large text'], ['reminder', 'Daily check-in reminder'], ['hideChat', 'Hide chat button']].map(([key, label]) => (
                <label key={key} className="flex items-center justify-between border-b border-[#e4e7ec] py-5">
                  <span className="font-semibold">{t(prefs.lang, label)}</span>
                  <input type="checkbox" role="switch" className="switch" checked={prefs[key]} onChange={(e) => setPref(key, e.target.checked)} />
                </label>
              ))}
              <div className="flex items-center justify-between py-5">
                <span className="font-semibold">{t(prefs.lang, 'Language')}</span>
                <span className="flex gap-2">
                  {[['en', 'English'], ['hi', 'हिन्दी']].map(([code, name]) => (
                    <button key={code} type="button" aria-pressed={prefs.lang === code} onClick={() => setPref('lang', code)} className={`plain rounded-full border px-4 py-1.5 ${prefs.lang === code ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-[#d0d5dd]'}`}>{name}</button>
                  ))}
                </span>
              </div>
              <p className="pb-4 text-xs text-[#667085]">Saved on this device. Hindi covers menus, tabs and main labels.</p>
            </>
          )}
          {section === 'Security' && (
            <>
              <Row title="Password" text="At least 8 characters.">
                <form onSubmit={changePassword} className={`grid max-w-sm gap-3 ${plain}`}>
                  <input name="password" aria-label="New password" placeholder="New password" type="password" minLength={8} required autoComplete="new-password" />
                  <button className="justify-self-start">Update password</button>
                </form>
              </Row>
              <Row title="Sessions" text="Signs you out everywhere.">
                <button className="underline" onClick={() => supabase.auth.signOut({ scope: 'global' })}>Log out of all devices</button>
              </Row>
            </>
          )}
          {section === 'Privacy and data' && (
            <>
              <Row title="Export" text="A copy of your records."><button onClick={download}>Download my data</button></Row>
              <Row title="Erase records" text="Keeps your account.">
                <button className="plain rounded-lg border border-red-300 px-4 py-2 font-semibold text-red-700" onClick={() => removeData(false)}>Erase my records</button>
              </Row>
              <Row title="Delete account" text="Permanent. It cannot be undone.">
                <button className="plain rounded-lg bg-red-700 px-4 py-2 font-semibold text-white" onClick={() => removeData(true)}>Delete my account</button>
              </Row>
            </>
          )}
        </div>
      </main>
    )
  }

  const tab = (on) => `plain flex-1 rounded-full py-2 font-semibold ${on ? 'bg-white text-[#28508c] shadow' : 'text-[#5b6b88]'}`

  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-gradient-to-br from-[#16294a] to-[#4f7fc4] p-12 text-white md:flex">
        <Link to="/" className="text-xl font-bold">PCOS Insight AI</Link>
        <div>
          <h2 className="text-5xl font-bold leading-tight">Track.<br />Understand.<br />Thrive.</h2>
          <ul className="mt-8 space-y-3 text-lg">
            {['Keep your cycle history', 'Record symptoms and daily habits', 'Take a summary to your doctor'].map((t) => (
              <li key={t} className="!m-0 !border-white/20 !bg-white/10 !shadow-none">{t}</li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-[#cfe0f7]">For personal tracking and education. Not medical advice.</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Link to="/" className="text-sm font-semibold text-[#28508c]">← Back to home</Link>
          <h1 className="mt-4 text-3xl font-bold">{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1 text-[#5b6b88]">{signup ? 'Start your health record.' : 'Log in to see your dashboard.'}</p>

          <div className="mt-5 flex rounded-full bg-[#dce9fb] p-1">
            <button className={tab(!signup)} onClick={() => { setSignup(false); setMessage('') }}>Log in</button>
            <button className={tab(signup)} onClick={() => { setSignup(true); setMessage('') }}>Sign up</button>
          </div>

          <button className="plain mt-5 flex w-full items-center justify-center gap-3 rounded-lg border border-[#d0d5dd] bg-white py-3 font-semibold" onClick={google}>
            <b className="text-lg text-[#1d4ed8]">G</b> Continue with Google
          </button>
          <p className="mt-4 text-center text-sm text-[#5b6b88]">or use your email</p>

          <form onSubmit={submit} className="mt-5 grid gap-4">
            <label>Email<input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Password<input name="password" type={show ? 'text' : 'password'} required minLength={signup ? 8 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Your password'} /></label>
            <div className="flex justify-between text-sm">
              <button type="button" className="underline" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'} password</button>
              {!signup && <button type="button" className="underline" onClick={forgot}>Forgot password?</button>}
            </div>
            <button>{signup ? 'Create account' : 'Log in'} →</button>
          </form>
          <p role="status" className="mt-4 text-center font-semibold">{message}</p>
        </div>
      </section>
    </main>
  )
}
