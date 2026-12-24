/**
 * /themes — каталог тем
 * - Skeleton loading
 * - Hover: scale + overlay
 * - Поиск + фильтры по категориям
 * - Крупные карточки с детальным превью VK-интерфейса и логотипом VK
 */
import { useState, useMemo, useDeferredValue } from 'react'
import { Link } from 'react-router-dom'
import { useCatalogLocation } from '../hooks/useCatalogLocation'
import { Search, Palette } from 'lucide-react'
import SEO from '../components/common/SEO'
import VkMiniPreview from '../components/common/VkMiniPreview'
import { themes, themeCategories } from '../data/themes'
import { useTranslation } from '../i18n'
import { themeTagLabel, themeDescription } from '../utils/themeLabels'

function SkeletonCard() {
    return (
        <div className="animate-pulse">
            <div className="rounded-2xl overflow-hidden bg-gray-200 dark:bg-gray-800" style={{ aspectRatio: '4/3' }} />
            <div className="mt-3 space-y-1.5 px-0.5">
                <div className="h-3.5 bg-gray-200 dark:bg-gray-800 rounded-full w-3/4" />
                <div className="h-2.5 bg-gray-200 dark:bg-gray-800 rounded-full w-1/2" />
            </div>
        </div>
    )
}

function ThemeCard({ theme, catalogState, rememberPosition }) {
    const { t } = useTranslation()
    return (
        <Link to={`/themes/${theme.id}`} state={catalogState} onClick={rememberPosition} className="group block rounded-2xl focus-visible:outline-blue-500">
            <div
                className="theme-card-preview relative rounded-2xl overflow-hidden border border-black/5 dark:border-white/5
                           transition-all duration-150 group-hover:-translate-y-1.5 group-hover:shadow-2xl"
                style={{ background: theme.preview.bg, aspectRatio: '4/3' }}
            >
                <VkMiniPreview
                    bg={theme.preview.bg}
                    card={theme.preview.card}
                    accent={theme.preview.accent}
                />

                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-all duration-150 z-10" />

                <div className="absolute inset-0 z-20 flex items-center justify-center
                               opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 translate-y-1 group-hover:translate-y-0 group-focus-visible:translate-y-0 transition-all duration-200 motion-reduce:transform-none">
                    <span className="px-4 py-1.5 bg-white/90 dark:bg-gray-950/90 text-gray-900 dark:text-white
                                     text-[11px] font-bold rounded-full shadow-lg tracking-widest uppercase select-none">
                        {t('themesPage.open')}
                    </span>
                </div>
            </div>

            <div className="mt-2.5 px-0.5">
                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate
                              group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {theme.name}
                </p>
                <div className="flex gap-1.5 mt-0.5 flex-wrap">
                    {theme.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="text-[11px] text-gray-600 dark:text-gray-400">{themeTagLabel(t, tag)}</span>
                    ))}
                </div>
            </div>
        </Link>
    )
}

export default function Themes() {
    const { t, lang } = useTranslation()
    const { params, update, catalogState, rememberPosition } = useCatalogLocation()
    const search = params.get('q') || ''
    const category = params.get('category')
    const activeCategory = themeCategories.some(c => c.id === category) ? category : 'all'
    const setSearch = q => update({ q })
    const setActiveCategory = category => update({ category })
    const [isLoading] = useState(false)

    // Откладываем фильтрацию чтобы не блокировать ввод
    const deferredSearch = useDeferredValue(search)

    const translate = t
    const filtered = useMemo(() => themes.filter(t => {
        const q = deferredSearch.trim().toLowerCase()
        const matchSearch = !q ||
            t.name.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            themeDescription(t, lang).toLowerCase().includes(q) ||
            t.tags.some(tag => tag.includes(q) || themeTagLabel(translate, tag).toLowerCase().includes(q))
        const matchCat = activeCategory === 'all' || t.category === activeCategory
        return matchSearch && matchCat
    }), [deferredSearch, activeCategory, lang, translate])

    return (
        <div className="min-h-screen bg-white dark:bg-gray-950">
            <SEO
                title={t('themesPage.seoTitle')}
                description={t('themesPage.seoDescription')}
                url="/themes"
            />

            <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">

                {/* Hero */}
                <div className="mb-10">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-blue-600 dark:text-blue-400 uppercase mb-3">
                        <Palette className="w-3.5 h-3.5" />
                        {t('themesPage.count', { count: themes.length })}
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-black text-gray-950 dark:text-white leading-none tracking-tight mb-4">
                        {t('themesPage.titleTop')}<br />
                        <span className="text-gray-600 dark:text-gray-400">{t('themesPage.titleBottom')}</span>
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 max-w-lg">
                        {t('themesPage.subtitle')}
                    </p>
                </div>

                {/* Поиск */}
                <div className="relative mb-5">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        aria-label={t('themesPage.searchPlaceholder')}
                        placeholder={t('themesPage.searchPlaceholder')}
                        className="w-full pl-11 pr-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800
                                   rounded-xl text-gray-900 dark:text-white placeholder:text-gray-400
                                   focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/10 transition-all text-sm"
                    />
                </div>

                {/* Категории */}
                <div className="flex flex-wrap gap-2 mb-8">
                    <button
                        onClick={() => setActiveCategory('all')}
                        aria-pressed={activeCategory === 'all'}
                        className={`site-focus min-h-11 sm:min-h-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150
                            ${activeCategory === 'all'
                                ? 'bg-gray-950 dark:bg-white text-white dark:text-gray-950 shadow-sm'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                    >
                        {t('themesPage.all')}
                    </button>
                    {themeCategories.filter(c => c.id !== 'all').map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveCategory(cat.id)}
                            aria-pressed={activeCategory === cat.id}
                            className={`site-focus min-h-11 sm:min-h-0 px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-all duration-150
                                ${activeCategory === cat.id
                                    ? 'bg-gray-950 dark:bg-white text-white dark:text-gray-950 shadow-sm'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                        >
                            {t(`themesPage.categories.${cat.id}`)}
                        </button>
                    ))}
                </div>

                <p className="mb-4 text-sm text-gray-600 dark:text-gray-400" role="status">{t('catalog.results', { count: filtered.length })}</p>
                {/* Сетка — 4 колонки для читаемых крупных карточек */}
                {isLoading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                        {Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={i} />)}
                    </div>
                ) : filtered.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                        {filtered.map(theme => <ThemeCard key={theme.id} theme={theme} catalogState={catalogState} rememberPosition={rememberPosition} />)}
                    </div>
                ) : (
                    <div className="py-20 text-center text-gray-400 dark:text-gray-600">
                        <p className="text-lg mb-1">{t('themesPage.notFoundTitle')}</p>
                        <p className="text-sm">{t('themesPage.notFoundHint')}</p>
                        <button type="button" onClick={() => update({ q: '', category: 'all' })} className="mt-5 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white">{t('catalog.reset')}</button>
                    </div>
                )}

                {/* Инструкция */}
                <div className="mt-16 p-8 bg-gray-50 dark:bg-gray-900 rounded-3xl">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-5">{t('themesPage.howTitle')}</h2>
                    <div className="grid sm:grid-cols-3 gap-6">
                        {t('themesPage.steps').map((s, i) => (
                            <div key={i} className="flex gap-3">
                                <div className="w-7 h-7 rounded-full bg-gray-950 dark:bg-white text-white dark:text-gray-950
                                                text-xs font-bold flex items-center justify-center flex-shrink-0">
                                    {i + 1}
                                </div>
                                <div>
                                    <p className="font-semibold text-gray-900 dark:text-white text-sm">{s.title}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
