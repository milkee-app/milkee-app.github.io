(() => {
  const script = document.currentScript;
  if (location.origin !== 'https://milkee-app.github.io' ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;

  // Use one shared placeholder. Pageview totals never need a visitor or session ID.
  void fetch('https://eu.i.posthog.com/capture/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
    body: JSON.stringify({
      api_key: script.dataset.token,
      event: '$pageview',
      distinct_id: 'anonymous',
      properties: {
        source: 'milkee_website',
        $host: 'milkee-app.github.io',
        $pathname: script.dataset.page,
        $current_url: location.origin + script.dataset.page,
        $process_person_profile: false,
        $geoip_disable: true,
        $ip: '0.0.0.0',
      },
    }),
  }).catch(() => {});
})();
