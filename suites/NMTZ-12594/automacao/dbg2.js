module.exports = async (p) => {
  return await p.evaluate(() => {
    const d = document.querySelector('.p-dialog'); if (!d) return 'sem dialog';
    return d.innerHTML.replace(/\s+/g,' ').replace(/nmtz_pk_\S+/g,'nmtz_pk_<oculto>').slice(0, 1800);
  });
};
