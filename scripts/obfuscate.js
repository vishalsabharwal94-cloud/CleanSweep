const fs = require('fs');
const path = require('path');
const JavaScriptObfuscator = require('javascript-obfuscator');

const obfuscationOptions = {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.75,
    deadCodeInjection: true,
    deadCodeInjectionThreshold: 0.4,
    debugProtection: false,
    disableConsoleOutput: true,
    identifierNamesGenerator: 'hexadecimal',
    log: false,
    numbersToExpressions: true,
    renameGlobals: false,
    selfDefending: false,
    simplify: true,
    splitStrings: true,
    splitStringsChunkLength: 10,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayCallsTransformThreshold: 0.5,
    stringArrayEncoding: ['rc4'],
    stringArrayIndexShift: true,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayWrappersCount: 1,
    stringArrayWrappersChainedCalls: true,
    stringArrayWrappersParametersMaxCount: 2,
    stringArrayWrappersType: 'variable',
    stringArrayThreshold: 0.75,
    target: 'node',
    unicodeEscapeSequence: false
};

const obfuscateFile = (filePath) => {
    console.log(`Obfuscating ${filePath}...`);
    const code = fs.readFileSync(filePath, 'utf8');
    const obfuscationResult = JavaScriptObfuscator.obfuscate(code, obfuscationOptions);
    fs.writeFileSync(filePath, obfuscationResult.getObfuscatedCode(), 'utf8');
};

const main = () => {
    const buildTempDir = path.join(__dirname, '..', '.build-temp');
    if (!fs.existsSync(buildTempDir)) {
        fs.mkdirSync(buildTempDir);
    }

    // 1. Copy main process files to .build-temp and obfuscate them
    const filesToProtect = ['main.js', 'preload.js', 'fallback-scripts.js'];
    for (const file of filesToProtect) {
        const srcPath = path.join(__dirname, '..', file);
        const destPath = path.join(buildTempDir, file);
        fs.copyFileSync(srcPath, destPath);
        obfuscateFile(destPath);
    }

    // 2. Obfuscate the built renderer files in-place
    const rendererAssetsDir = path.join(__dirname, '..', 'dist', 'renderer', 'assets');
    if (fs.existsSync(rendererAssetsDir)) {
        const files = fs.readdirSync(rendererAssetsDir);
        for (const file of files) {
            if (file.endsWith('.js')) {
                const rendererFilePath = path.join(rendererAssetsDir, file);
                // For browser target, use a slightly different config
                const rendererOptions = { ...obfuscationOptions, target: 'browser' };
                const code = fs.readFileSync(rendererFilePath, 'utf8');
                const result = JavaScriptObfuscator.obfuscate(code, rendererOptions);
                fs.writeFileSync(rendererFilePath, result.getObfuscatedCode(), 'utf8');
                console.log(`Obfuscated renderer file: ${file}`);
            }
        }
    } else {
        console.warn('Renderer dist folder not found. Run vite build first.');
    }
    
    console.log('Obfuscation complete!');
};

main();
