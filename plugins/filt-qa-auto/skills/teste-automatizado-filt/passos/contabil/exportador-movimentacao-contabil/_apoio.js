// Tela: Contábil › Exportar Movimentação — ajudantes (não é cenário)
const zlib = require('zlib');

// Lê um .zip em memória (só deflate/store; usa o diretório central porque o arquivo vem com "data descriptor"). → { 'nome.txt': 'conteúdo' }
function lerZip(buf) {
  const out = {};
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return null;
  const n = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const metodo = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const nome = buf.slice(p + 46, p + 46 + nlen).toString('utf8');
    const lnlen = buf.readUInt16LE(off + 26), lelen = buf.readUInt16LE(off + 28);
    const dados = buf.slice(off + 30 + lnlen + lelen, off + 30 + lnlen + lelen + csize);
    const bruto = metodo === 8 ? zlib.inflateRawSync(dados) : dados;
    // os arquivos da exportação vêm em Latin-1/CP1252 (acentos); se for UTF-8 válido usa UTF-8
    const u8 = bruto.toString('utf8');
    out[nome] = u8.includes('\ufffd') ? bruto.toString('latin1') : u8;
    p += 46 + nlen + elen + clen;
  }
  return out;
}

module.exports = { lerZip };
