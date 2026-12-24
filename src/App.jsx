import { Routes, Route, Navigate, useLocation, matchPath } from 'react-router-dom'
import { lazy, Suspense, useLayoutEffect } from 'react'
import ScrollToTop from './components/common/ScrollToTop'
import Header from './components/common/Header'
import Footer from './components/common/Footer'
import Loading from './components/common/Loading'
import Analytics from './components/common/Analytics'

import { products } from './data/products'
import { BACKGROUND_DOC, WEB_WALLPAPER_GUIDE } from './data/legacyWallpaperRoutes'

// A prerendered document is a browser snapshot, not React server markup.
// Warm just its matching route before replacing that snapshot. For ordinary
// in-app navigation the original React.lazy / Suspense behavior stays intact.
function entryRoute(importer) {
    const LazyPage = lazy(importer)
    let entryComponent
    function Page(props) {
        const Component = entryComponent || LazyPage
        return <Component {...props} />
    }
    Page.preload = async () => { entryComponent = (await importer()).default }
    return Page
}

const Browser = entryRoute(() => import('./pages/Browser'))
const Android = entryRoute(() => import('./pages/Android'))
const Lampa = entryRoute(() => import('./pages/Lampa'))
const ProductComingSoon = entryRoute(() => import('./pages/ProductComingSoon'))
const Home = entryRoute(() => import('./pages/Home'))
const Welcome = entryRoute(() => import('./pages/Welcome'))
const Uninstall = entryRoute(() => import('./pages/Uninstall'))
const Changelog = entryRoute(() => import('./pages/Changelog'))
const ChangelogVersion = entryRoute(() => import('./pages/ChangelogVersion'))
const News = entryRoute(() => import('./pages/News'))
const NewsPost = entryRoute(() => import('./pages/NewsPost'))
const DocsWorkspace = entryRoute(() => import('./pages/DocsWorkspace'))
const Privacy = entryRoute(() => import('./pages/Privacy'))
const Terms = entryRoute(() => import('./pages/Terms'))
const NotFound = entryRoute(() => import('./pages/NotFound'))
const Themes = entryRoute(() => import('./pages/Themes'))
const ThemePreview = entryRoute(() => import('./pages/ThemePreview'))
const ThemeDetail = entryRoute(() => import('./pages/ThemeDetail'))
const FirefoxInstall = entryRoute(() => import('./pages/FirefoxInstall'))

export function preloadEntryRoute(pathname) {
    const routes = [
        ['/', Home], ['/browser', Browser], ['/android', Android], ['/lampa', Lampa],
        ...products.filter(p => p.status !== 'ready' && p.id !== 'android').map(p => [p.href, ProductComingSoon]),
        ['/welcome', Welcome], ['/uninstall', Uninstall], ['/browser/changelog', Changelog],
        ['/browser/changelog/:version', ChangelogVersion], ['/news', News], ['/news/:slug', NewsPost],
        ['/docs/*', DocsWorkspace], ['/privacy', Privacy], ['/terms', Terms], ['/themes', Themes],
        ['/theme/:encoded?', ThemePreview], ['/themes/:id', ThemeDetail], ['/firefox', FirefoxInstall],
        ['/changelog', Changelog], ['/changelog/:version', ChangelogVersion],
        ['/wallpapers/*', DocsWorkspace],
    ]
    return (routes.find(([pattern]) => matchPath({ path: pattern, end: true }, pathname))?.[1] || NotFound).preload()
}

function LegacyChangelog() {
    const { pathname, search, hash } = useLocation()
    return <Navigate to={'/browser' + pathname + search + hash} replace />
}

function LegacyWallpaperGuide() {
    const { hash } = useLocation()
    return <Navigate to={WEB_WALLPAPER_GUIDE + hash} replace />
}

function EntryReady() {
    useLayoutEffect(() => {
        if (window.__PRERENDER_INJECTED?.isPrerender) {
            window.__VKIFY_PRERENDER_READY = true
        } else {
            const root = document.getElementById('root')
            root?.removeAttribute('data-vkify-snapshot')
            root?.setAttribute('data-vkify-mounted', 'true')
        }
    }, [])
    return null
}

function App() {
    const isPrerender = window.__PRERENDER_INJECTED?.isPrerender
    const { pathname } = useLocation()
    const isHome = pathname === '/'
    const isWelcome = pathname === '/welcome' || pathname === '/welcome/'

    return (
        <div className={`min-h-screen flex flex-col ${isHome ? 'home-canvas' : isWelcome ? 'welcome-canvas' : 'bg-primary'}`}>
            {!isPrerender && <Analytics />}
            <Header />
            <main className="flex-1">
                <Suspense fallback={<Loading />}>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/browser" element={<Browser />} />
                        {products.filter(product => product.id !== 'browser').map(product => (
                            <Route key={product.id} path={product.href} element={product.id === 'android' ? <Android /> : product.id === 'lampa' ? <Lampa /> : <ProductComingSoon key={product.id} product={product} />} />
                        ))}
                        <Route path="/welcome" element={<Welcome />} />
                        <Route path="/uninstall" element={<Uninstall />} />
                        <Route path="/browser/changelog" element={<Changelog />} />
                        <Route path="/changelog" element={<LegacyChangelog />} />
                        <Route path="/browser/changelog/:version" element={<ChangelogVersion />} />
                        <Route path="/changelog/:version" element={<LegacyChangelog />} />
                        <Route path="/news" element={<News />} />
                        <Route path="/news/:slug" element={<NewsPost />} />
                        <Route path="/docs/*" element={<DocsWorkspace />} />
                        <Route path="/privacy" element={<Privacy />} />
                        <Route path="/terms" element={<Terms />} />
                        <Route path="/themes" element={<Themes />} />
                        <Route path="/theme/:encoded?" element={<ThemePreview />} />
                        <Route path="/themes/:id" element={<ThemeDetail />} />
                        <Route path="/wallpapers" element={<Navigate to={BACKGROUND_DOC} replace />} />
                        <Route path="/wallpapers/guide" element={<LegacyWallpaperGuide />} />
                        <Route path="/wallpapers/:id" element={<Navigate to={BACKGROUND_DOC} replace />} />
                        <Route path="/firefox" element={<FirefoxInstall />} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                    {/* Restart the single finite flurry only after a new page resolves.
                        Query, locale, theme and in-page anchor changes keep this node. */}
                    <div key={pathname.replace(/\/+$/, '')} className="season-snow" aria-hidden="true" />
                    <ScrollToTop />
                    <EntryReady />
                </Suspense>
            </main>
            <Footer seamless={isHome || isWelcome} />
        </div>
    )
}

export default App
