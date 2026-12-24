import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import { ArrowRight, ChevronDown, List } from 'lucide-react'
import SEO from './SEO'
import { useTranslation } from '../../i18n'
import { legalParagraphs, legalSectionIds, legalTextParts } from '../../utils/legalDocument'

function LegalText({ content }) {
  return legalTextParts(content).map(({text,href},index) => href ? <a key={index} href={href} target="_blank" rel="noopener noreferrer" className="site-focus rounded-sm text-blue-700 underline decoration-blue-400/50 underline-offset-2 hover:decoration-current dark:text-blue-300">{text}</a> : text)
}

function Contents({ sections, ids, active, onSelect, mobile = false, pathname, label }) {
  return <nav aria-label={label} data-legal-contents={mobile?'mobile':'desktop'}>
    <ol className="space-y-0.5">
      {sections.map((section,index) => <li key={ids[index]}><Link to={{pathname,hash:'#'+ids[index]}} onClick={onSelect} data-legal-link={ids[index]}
        aria-current={active===ids[index]?'location':undefined}
        className={`site-focus flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-sm leading-snug transition-colors lg:min-h-9 ${active===ids[index] ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'}`}>
        <span className="shrink-0 text-xs tabular-nums opacity-70" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><span className="min-w-0 break-words">{section.title}</span>
      </Link></li>)}
    </ol>
  </nav>
}

export default function LegalDocument({ kind }) {
  const { t, lang } = useTranslation()
  const { pathname, hash, key } = useLocation()
  const navType = useNavigationType()
  const documentCopy = t('legal.'+kind)
  const { sections } = documentCopy
  const ids = legalSectionIds[kind]
  const details = useRef(null)
  const previousHash = useRef(hash)
  const [active,setActive] = useState(ids[0])
  const other = kind==='privacy'?'terms':'privacy'
  const label=t('legal.contents')

  // Deep links and Back work even when the lazy article mounts after the
  // browser's initial attempt to locate the anchor. No scroll timer or delay.
  useLayoutEffect(()=>{
    const previous=previousHash.current
    previousHash.current=hash
    const id=hash.slice(1)
    if(!ids.includes(id)){
      // A keyboard-selected section can be far off screen after Back to the
      // bare document. Restore focus to the available contents control.
      const previousId=previous.slice(1)
      if(!hash&&navType==='POP'&&ids.includes(previousId)){
        const mobile=details.current
        const target=mobile?.getBoundingClientRect().width ? mobile.querySelector('summary') : window.document.querySelector(`[data-legal-contents="desktop"] [data-legal-link="${previousId}"]`)
        target?.focus({preventScroll:true})
      }
      return
    }
    const heading=window.document.getElementById(id)
    if(!heading)return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    heading.scrollIntoView({block:'start', behavior:reduced||navType==='POP'?'instant':'smooth'})
    if(navType!=='POP'||previous!==hash)heading.focus({preventScroll:true})
    setActive(id)
  },[hash,key,ids,navType,lang])

  useLayoutEffect(()=>{
    let frame=0
    const update=()=>{
      frame=0
      // The 820px tablet still has a 64px header, but uses the 112px
      // md anchor margin. Keep the active-section threshold beyond both.
      const offset=Math.max(120,(window.document.querySelector('header nav')?.getBoundingClientRect().height||80)+44)
      let current=ids[0]
      for(const id of ids){const el=window.document.getElementById(id);if(el&&el.getBoundingClientRect().top<=offset)current=id;else break}
      setActive(current)
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)}
    update();window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule)
    return()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);if(frame)cancelAnimationFrame(frame)}
  },[ids])
  const closeMobile=event=>{if(event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&details.current)details.current.open=false}

  return <div data-legal-document={kind} className="min-h-screen bg-white pb-16 pt-24 text-gray-900 dark:bg-gray-950 dark:text-white sm:pt-28 sm:pb-20">
    <SEO title={documentCopy.seoTitle} description={documentCopy.seoDescription} url={'/'+kind} locale={lang} />
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <header className="mb-6 sm:mb-8">
        <h1 className="max-w-full break-words text-[clamp(1.5rem,5.5vw,3rem)] font-bold leading-tight tracking-tight text-gray-900 dark:text-white">{documentCopy.titleTop}{' '}<span className="text-blue-700 dark:text-blue-300">{documentCopy.titleAccent}</span></h1>
        <p data-legal-updated className="mt-3 text-sm text-gray-600 dark:text-gray-400">{documentCopy.lastUpdated}</p>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(240px,285px)] lg:gap-10 xl:grid-cols-[minmax(0,760px)_minmax(0,1fr)] xl:gap-16">
        <article className="min-w-0 max-w-[48rem]">
          <div data-legal-intro className="mb-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-base leading-relaxed text-gray-700 dark:border-blue-800/40 dark:bg-blue-500/10 dark:text-gray-200 sm:mb-7 sm:p-5 sm:text-lg">
            {kind==='privacy'?<p><strong className="font-semibold text-gray-900 dark:text-white">{documentCopy.keyLabel}</strong>{' '}{documentCopy.keyText}</p>:<p>{documentCopy.intro}</p>}
          </div>
          <details ref={details} className="group mb-7 rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900 lg:hidden">
            <summary data-legal-mobile-toggle className="site-focus flex min-h-12 cursor-pointer list-none items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold [&::-webkit-details-marker]:hidden"><List className="size-4 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden="true" /><span className="flex-1">{label}</span><ChevronDown className="size-4 shrink-0 text-gray-500 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
            <div className="border-t border-gray-200 p-2 dark:border-gray-800"><Contents sections={sections} ids={ids} active={active} pathname={pathname} onSelect={closeMobile} label={label} mobile /></div>
          </details>
          <div data-legal-sections className="space-y-7 sm:space-y-9">
            {sections.map((section,index)=><section key={ids[index]} data-legal-section={ids[index]} aria-labelledby={ids[index]} className="border-t border-gray-200 pt-5 dark:border-gray-800 sm:pt-7">
              <h2 id={ids[index]} tabIndex={-1} className="site-focus mb-3 flex scroll-mt-24 items-baseline gap-2.5 rounded-md text-xl font-bold leading-tight text-gray-900 dark:text-white md:scroll-mt-28 sm:mb-4 sm:text-2xl"><span className="shrink-0 text-sm font-medium tabular-nums text-blue-700 dark:text-blue-300" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><span className="min-w-0 break-words">{section.title}</span></h2>
              <div data-legal-content className="space-y-3 break-words text-base leading-[1.7] text-gray-700 dark:text-gray-300 sm:space-y-4 sm:text-[17px]">
                {legalParagraphs(section.content,lang).map((paragraph,i)=><p key={i}><LegalText content={paragraph} /></p>)}
                {!!section.items?.length&&<ul className="list-disc space-y-2 pl-5 marker:text-blue-600 dark:marker:text-blue-400">{section.items.map((item,i)=><li key={i} className="pl-1"><LegalText content={item} /></li>)}</ul>}
              </div>
            </section>)}
          </div>
          {documentCopy.footerNote&&<p data-legal-note className="mt-7 border-t border-gray-200 pt-5 text-sm leading-relaxed text-gray-600 dark:border-gray-800 dark:text-gray-400 sm:mt-9">{documentCopy.footerNote}</p>}
          <div className="mt-6 border-t border-gray-200 pt-4 dark:border-gray-800 sm:mt-8"><Link data-legal-other to={'/'+other} className="site-focus inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300">{t('legal.'+other+'.seoTitle')}<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link></div>
        </article>
        <aside className="hidden h-full min-w-0 lg:block xl:w-full xl:max-w-[320px] xl:justify-self-end">
          <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-2 flex items-center gap-2 px-2.5 text-sm font-semibold"><List className="size-4 text-blue-700 dark:text-blue-300" aria-hidden="true" />{label}</h2>
            <Contents sections={sections} ids={ids} active={active} pathname={pathname} label={label} />
          </div>
        </aside>
      </div>
    </div>
  </div>
}
