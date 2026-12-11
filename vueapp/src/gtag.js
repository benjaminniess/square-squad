/**
 * Minimal Google Analytics (gtag.js) plugin.
 *
 * Exposes this.$gtag.pageview() and this.$gtag.event(), the only two calls
 * the components use. Only installed when the server sends a GA_ID.
 */
export default {
  install(app, { id }) {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () {
      window.dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    window.gtag('config', id, { send_page_view: false })

    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
    document.head.appendChild(script)

    app.config.globalProperties.$gtag = {
      pageview(page) {
        const path = typeof page === 'string' ? page : page.fullPath
        window.gtag('event', 'page_view', { page_path: path })
      },
      event(name, params = {}) {
        window.gtag('event', name, params)
      }
    }
  }
}
