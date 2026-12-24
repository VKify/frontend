import { Helmet } from 'react-helmet-async'
import config from '../../config'
import { useTranslation } from '../../i18n'

export default function SEO({
  title,
  description,
  image,
  url,
  type = 'website',
  robots = 'index, follow',
  locale,
  appSchema = false
}) {
  const { lang, t } = useTranslation()
  const documentLanguage = locale || lang
  const siteTitle = config.app.name
  const siteUrl = config.app.url.replace(/\/$/, '')
  
  const fullTitle = title 
    ? `${title} — ${siteTitle}` 
    : `${siteTitle} — Расширение для кастомизации ВКонтакте`
  
  const defaultDescription = t('seo.homeDescription')
  const finalDescription = description || defaultDescription
  
  // Формируем полный URL для изображения
  const defaultImage = `${siteUrl}/og-image.png`
  const finalImage = image 
    ? (image.startsWith('http') ? image : `${siteUrl}${image}`)
    : defaultImage

  const finalUrl = url
    ? (url.startsWith('http') ? url : `${siteUrl}${url}`)
    : `${siteUrl}/`

  // JSON-LD для главной: расширение как SoftwareApplication.
  // aggregateRating намеренно НЕ добавляем, пока нет реального рейтинга из
  // сторов — Google пессимизирует выдуманные оценки. Добавить вместе с
  // подключением реальных отзывов (см. пункт «социальные доказательства»).
  const appLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: siteTitle,
    applicationCategory: 'BrowserApplication',
    operatingSystem: 'Chrome, Firefox, Edge, Opera',
    description: finalDescription,
    url: siteUrl,
    image: defaultImage,
    inLanguage: documentLanguage === 'en' ? 'en-US' : 'ru-RU',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'RUB',
    },
  }

  return (
    <Helmet defer={!window.__PRERENDER_INJECTED?.isPrerender}>
      <title>{fullTitle}</title>
      <meta name="description" content={finalDescription} />
      
      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={finalImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={fullTitle} />
      <meta property="og:url" content={finalUrl} />
      <meta property="og:site_name" content={siteTitle} />
      <meta property="og:locale" content={documentLanguage === 'en' ? 'en_US' : 'ru_RU'} />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={finalImage} />
      
      {/* Canonical */}
      <link rel="canonical" href={finalUrl} />
      
      {/* Additional */}
      <meta name="robots" content={robots} />
      <meta name="author" content={`${siteTitle} Team`} />
      <meta name="keywords" content="VKify, VK, ВКонтакте, расширение, кастомизация, темы, блокировка рекламы, приватность" />
      
      {/* Theme Color */}
      <meta name="theme-color" content="#0077ff" />
      <meta name="msapplication-TileColor" content="#0077ff" />

      {/* Structured data — расширение как приложение (rich snippet в выдаче) */}
      {appSchema && (
        <script type="application/ld+json">
          {JSON.stringify(appLd)}
        </script>
      )}
    </Helmet>
  )
}
