// Runs before anything is drawn. At the front address (or #opening) the opening picture shows at once, without waiting
// for the other scripts. If those never come, the plain page shows itself after four seconds, as it does everywhere else.
{
  const root = document.documentElement;
  const paths = window.gdPaths, front = !paths || location.pathname.slice(paths.root.length).length < 2;   // a page of its own, such as /about, has no opening picture
  if (front && /^(#(opening)?)?$/i.test(location.hash)) {
    root.dataset.view = 'opening';
    setTimeout(() => { if (!root.classList.contains('js')) root.dataset.view = 'plain'; }, 4000);
  }
}
