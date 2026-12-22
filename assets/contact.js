// Shows a contact address only after a real press, so bots that read the page find none.
document.addEventListener('click', e => {
  const b = e.target.closest('button.mail');
  if (!b || !e.isTrusted) return;
  const text = b.dataset.k.match(/../g).reverse().map(h => String.fromCharCode(parseInt(h, 16) ^ 0x2a)).join('');
  const a = document.createElement('a');
  a.href = 'mailto:' + text;
  a.textContent = text;
  b.replaceWith(a);
  a.focus();
});
