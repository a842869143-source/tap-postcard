import { useEffect, useState } from 'preact/hooks'
import { CheckCircle2, Info } from 'lucide-preact'

type Availability = 'file' | 'ready' | 'unknown' | 'checking'

// Show what the browser actually has, even if the network is currently on.
// The index holds all practice code, artwork and fonts. Never probe the
// network, request permanent storage or read another app's cache.
async function available(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return false
  const scope = new URL('./', location.href).href
  const worker = navigator.serviceWorker.controller
  if (!worker || worker.scriptURL !== scope + 'sw.js') return false
  const names = (await caches.keys()).filter(name => name.startsWith('tappostcard:' + scope + ':'))
  for (const cacheName of names) {
    const response = await caches.match(scope + 'index.html', { cacheName })
    if (response?.ok && response.headers.get('Content-Type')?.includes('text/html')) return true
  }
  return false
}

export function OfflineInfo({ t }: { t: (zh: string, en: string) => string }) {
  const [state, set] = useState<Availability>(location.protocol === 'file:' ? 'file' : 'checking')
  const version = document.querySelector<HTMLMetaElement>('meta[name="application-version"]')?.content
  useEffect(() => {
    if (location.protocol === 'file:') return
    let active = true
    function check() {
      void available()
        .catch(() => false)
        .then(ready => {
          if (active) set(ready ? 'ready' : 'unknown')
        })
    }
    check()
    let service: ServiceWorkerContainer | undefined
    try {
      service = navigator.serviceWorker
    } catch {
      /* Storage may be disabled. */
    }
    service?.addEventListener('controllerchange', check)
    return () => {
      active = false
      service?.removeEventListener('controllerchange', check)
    }
  }, [])
  return (
    <div class="offline-info" role="status" data-offline={state}>
      <strong>
        {state === 'ready' || state === 'file' ? <CheckCircle2 /> : <Info />}
        {state === 'file'
          ? t('正在使用离线文件', 'Using the offline file')
          : state === 'ready'
            ? t('这台设备已缓存练习页', 'Practice page cached')
            : state === 'checking'
              ? t('正在检查离线状态', 'Checking offline access')
              : t('暂时无法确认离线可用', 'Offline access unconfirmed')}
        {version && <small>v{version}</small>}
      </strong>
      <p>
        {state === 'file'
          ? t(
              '下次打开保留的 HTML 文件就能练。二维码和链接指向在线版。',
              'Keep the HTML file to practice again. Links and QR codes lead to the web app.',
            )
          : state === 'ready'
            ? t(
                '可用当前浏览器离线练习。清除网站数据后需要重新联网。',
                'Use this browser to practice offline. Clearing site data removes the copy.',
              )
            : t(
                '需要在没网的地方练？请提前从 GitHub 下载离线文件。',
                'For reliable access without internet, save the standalone file from GitHub in advance.',
              )}
      </p>
      {state !== 'file' && (
        <a
          class="text-btn"
          href="https://github.com/a842869143-source/tap-postcard/releases/latest/download/TapPostcard.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('下载离线版', 'Download offline file')}
        </a>
      )}
    </div>
  )
}
