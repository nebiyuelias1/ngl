import { useState } from 'react'
import { ex } from '../data/exercises'
import { Icon, useOnline } from './common'

const src = (id: string, quiet: boolean) =>
  `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&autoplay=1${quiet ? `&mute=1&loop=1&playlist=${id}` : ''}`

/** Real demonstrations on YouTube. Nothing loads from YouTube's player until you tap, except in guided sessions. */
export function Video({ id, auto = false }: { id: string; auto?: boolean }) {
  const e = ex(id), online = useOnline()
  const [which, setWhich] = useState(0), [on, setOn] = useState(auto)
  const v = e.videos[which]
  return <div className="tight">
    <div className="video">
      {!online ? <div className="off"><strong>Video needs a connection</strong><span className="small">The form cues still work offline.</span></div>
        : on ? <iframe key={v.id} src={src(v.id, auto)} title={`${e.name} demonstration by ${v.by}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <><img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" /><button className="play" aria-label={`Play ${e.name} demonstration`} onClick={() => setOn(true)}><span><Icon n="play" size={30} /></span></button></>}
    </div>
    <div className="row between small muted"><span>{v.by}</span><span className="row gap6"><button style={{ minHeight: 32 }} onClick={() => setWhich(1 - which)}><u>Other video</u></button><a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">YouTube</a></span></div>
  </div>
}
