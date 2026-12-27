(() => {
  const byId = (id) => document.getElementById(id);
  let link = '';

  const showLink = () => {
    const secret = location.hash.slice(1);
    const valid = /^[A-Za-z0-9_-]{43}$/.test(secret);
    link = valid ? location.origin + location.pathname + '#' + secret : '';
    byId('actions').hidden = !valid;
    byId('invalid').hidden = valid;
    byId('link').hidden = true;
    byId('status').textContent = '';
    if (valid) byId('open').href = 'splitrek://join?link=' + encodeURIComponent(link);
  };

  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link);
      byId('status').textContent = 'Link copied.';
    } catch {
      const field = byId('link');
      field.value = link;
      field.hidden = false;
      field.select();
      byId('status').textContent = 'Copy the selected link below.';
    }
  });

  addEventListener('hashchange', showLink);
  showLink();
})();
