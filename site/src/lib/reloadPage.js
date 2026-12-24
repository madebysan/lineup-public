const RELOADED_BUILD = 'lineup-reloaded-build'

// Offline, a reload would replace a working page with the browser's error page.
const isOffline = () => navigator.onLine === false

export function reloadWhenOnline() {
  if (!isOffline()) window.location.reload()
}

// A deployment removes the script files an open tab still expects. Reload to get the
// new ones, once per build, so a file that stays missing cannot cause a loop.
export function reloadOnce(build) {
  if (isOffline()) return
  try {
    if (sessionStorage.getItem(RELOADED_BUILD) === build) return
    sessionStorage.setItem(RELOADED_BUILD, build)
  } catch {
    return // Without storage, a second attempt would look like the first.
  }
  window.location.reload()
}
