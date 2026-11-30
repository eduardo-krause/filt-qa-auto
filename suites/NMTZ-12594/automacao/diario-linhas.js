module.exports = async (p) => {
  await p.mouse.click(164, 352); await p.waitForTimeout(6000);
  const t = await p.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
  return { t };
};
