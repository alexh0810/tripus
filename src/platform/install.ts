export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iPadOS reports as Mac, so touch points tell them apart.
export const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export const shouldShowInstallBanner = (dismissed: boolean) => isIos() && !isStandalone() && !dismissed;
