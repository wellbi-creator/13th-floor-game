declare global {
  interface Window {
    Telegram?: { WebApp?: {
      ready: () => void
      expand: () => void
      initData: string
      initDataUnsafe?: { user?: { id: number; first_name?: string; username?: string } }
      colorScheme?: 'light' | 'dark'
    } }
  }
}

export function initTelegram() {
  const webApp = window.Telegram?.WebApp
  if (!webApp) return null
  webApp.ready()
  webApp.expand()
  return webApp
}
