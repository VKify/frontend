import Roadmap from '../components/home/Roadmap'
import Hero from '../components/home/Hero'
import EcosystemHeroVisual from '../components/home/EcosystemHeroVisual'
import { ArrowRight, BookOpen } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import SEO from '../components/common/SEO'
import Section, { SectionHeader } from '../components/common/Section'
import ProductsGrid from '../components/home/ProductsGrid'
import LatestNews from '../components/home/LatestNews'
import { useTranslation } from '../i18n'

const browserSections = ['#browsers', '#features', '#whats-new', '#how-it-works', '#stats', '#screenshots', '#faq', '#cta']

export default function Home() {
  const { t, lang } = useTranslation()
  const { hash, search } = useLocation()
  if (browserSections.includes(hash)) {
    return <Navigate to={{ pathname: '/browser', search, hash }} replace />
  }

  return (
    <div className="text-gray-900 dark:text-white">
      <SEO title={t('ecosystem.seoTitle')} description={t('ecosystem.subtitle')} image="/og/products/ecosystem.png" locale={lang} />
      <Hero ecosystem visual={<EcosystemHeroVisual />} />

      <Section id="products" variant="transparent" className="!py-20 sm:!py-24 lg:!py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader reveal={false} className="!mb-10 sm:!mb-14 lg:!mb-20" title={t('ecosystem.availableHeading')} />
          <ProductsGrid />
          <div className="mt-10 flex justify-center">
            <Link to="/docs" className="inline-flex min-h-12 items-center gap-3 rounded-xl px-5 py-3 text-base font-semibold text-blue-600 transition-colors hover:bg-blue-500/10 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-blue-400"><BookOpen className="size-5" />{t('footer.links.docs')}<ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </Section>

      {/* Future products appear once. Full feature guides and the support CTA
          stay on /browser, and the shared footer retains social/support links. */}
      <Roadmap />
      <LatestNews />
    </div>
  )
}
