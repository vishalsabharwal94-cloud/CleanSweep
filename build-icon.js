const fs = require('fs');
const { Jimp } = require('jimp');

async function build() {
  const pngToIco = (await import('png-to-ico')).default;
  const inPath = 'C:\\Users\\visha\\.gemini\\antigravity-ide\\brain\\28f717e4-3f32-423c-9800-1d70d4e1edec\\cleansweep_icon_1780977796268.png';
  const pngPath = 'C:\\Users\\visha\\.gemini\\antigravity-ide\\scratch\\CleanSweep\\assets\\temp.png';
  
  const image = await Jimp.read(inPath);
  await image.resize({ w: 256, h: 256 }).write(pngPath);
  
  const buf = await pngToIco(pngPath);
  fs.writeFileSync('C:\\Users\\visha\\.gemini\\antigravity-ide\\scratch\\CleanSweep\\assets\\icon.ico', buf);
  fs.unlinkSync(pngPath);
  console.log('Icon generated successfully!');
}

build().catch(console.error);
