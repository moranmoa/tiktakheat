// English home page only, before it paints: a visitor who picked French earlier gets French.
try {
  if (localStorage.getItem('tiktak-lang') === 'fr') {
    location.replace(document.currentScript.dataset.fr + location.search + location.hash);
  }
} catch {}
