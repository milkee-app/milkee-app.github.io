(() => {
  const script = document.currentScript;
  if (location.origin !== 'https://milkee-app.github.io' ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;

  const page = script.dataset.page;
  function capture(event, properties = {}) {
    // All events use a shared placeholder for aggregate counts.
    void fetch('https://eu.i.posthog.com/capture/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      body: JSON.stringify({
        api_key: script.dataset.token,
        event,
        distinct_id: 'anonymous',
        properties: {
          source: 'milkee_website',
          $host: 'milkee-app.github.io',
          $pathname: page,
          $current_url: location.origin + page,
          $process_person_profile: false,
          $geoip_disable: true,
          $ip: '0.0.0.0',
          ...properties,
        },
      }),
    }).catch(() => {});
  }

  capture('$pageview');

  document.addEventListener('change', ({ target }) => {
    const screen = target.matches('input[type="radio"][name="preview"]:checked') && target.value;
    if (['home', 'inventory', 'sharing'].includes(screen)) {
      capture('website_preview_selected', { screen });
    }
  });

  document.addEventListener('click', ({ target }) => {
    const destination = target.closest('a[data-audience-link]')?.dataset.audienceLink;
    if (destination === 'google_play') {
      capture('website_google_play_clicked');
    } else if (['app', 'storage', 'support', 'privacy'].includes(destination)) {
      capture('website_navigation_clicked', { destination });
    }
  });
})();
