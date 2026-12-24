for (const link of document.querySelectorAll('nav a[href^="#"]'))
  link.href = location.href.split('#')[0] + link.getAttribute('href');
for (const link of document.querySelectorAll('[data-exercise]')) {
  const to = new URL(location.href);
  to.search = '?exercise=' + link.dataset.exercise;
  to.hash = 'analyse';
  link.href = to.href;
}
if (location.hostname === 'www.data-science.lu' || location.hostname === 'data-science.lu')
  for (const a of document.querySelectorAll('[data-route]')) a.href = a.dataset.route;
