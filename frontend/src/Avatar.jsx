import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import I from './icons.jsx'

async function myPath() {
  const { data } = await supabase.auth.getSession()
  return `${data.session.user.id}/avatar`
}

export default function Avatar({ tile }) {
  const [url, setUrl] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    const { data } = await supabase.storage.from('avatars').createSignedUrl(await myPath(), 3600)
    if (data) setUrl(data.signedUrl)
  }
  useEffect(() => {
    load()
    // Every copy of the photo reloads when any one of them uploads.
    window.addEventListener('avatar-changed', load)
    return () => window.removeEventListener('avatar-changed', load)
  }, [])

  async function upload(e) {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) return setMessage('Use a picture under 2 MB.')
    const { error } = await supabase.storage.from('avatars').upload(await myPath(), file, { upsert: true, contentType: file.type })
    setMessage(error ? error.message : '')
    if (!error) window.dispatchEvent(new Event('avatar-changed'))
  }

  if (tile !== undefined) {
    return url ? <img src={url} alt="Your profile" className="h-full w-full object-cover" /> : tile
  }

  return (
    <label className="mb-3 block cursor-pointer text-center text-xs">
      <span className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white/10 text-3xl">
        {url ? <img src={url} alt="Your profile" className="h-full w-full object-cover" /> : <I e="👤" />}
      </span>
      <span className="mt-1 block">Change photo</span>
      <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={upload} />
      <span role="status">{message}</span>
    </label>
  )
}
