const fs = require('fs');
const path = require('path');

const novelsJsonPath = path.join(__dirname, 'Content/novels.json');
const stylePath = path.join(__dirname, 'style.css');
const scriptPath = path.join(__dirname, 'script.js');
const indexPath = path.join(__dirname, 'index.html');
const outputPath = path.join(__dirname, 'embed.html');

try {
    console.log('Generating self-contained embed.html...');

    // 1. Load and parse novels JSON
    if (!fs.existsSync(novelsJsonPath)) {
        throw new Error('Content/novels.json not found!');
    }
    const novels = JSON.parse(fs.readFileSync(novelsJsonPath, 'utf8'));

    // 2. Load chapter contents and convert covers to Base64
    for (const novel of novels) {
        console.log(`Processing novel: ${novel.title}`);
        
        // Base64 encode cover image if exists
        const coverPath = path.join(__dirname, novel.cover);
        if (fs.existsSync(coverPath)) {
            console.log(`  Encoding cover image: ${novel.cover}`);
            const imgBuffer = fs.readFileSync(coverPath);
            const ext = path.extname(novel.cover).substring(1).toLowerCase();
            const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
            novel.cover = `data:${mimeType};base64,${imgBuffer.toString('base64')}`;
        } else {
            console.warn(`  Warning: Cover image not found at ${novel.cover}`);
        }

        // Load chapter text files
        for (const chapter of novel.chapters) {
            const chapPath = path.join(__dirname, chapter.file);
            if (!fs.existsSync(chapPath)) {
                throw new Error(`Chapter file not found: ${chapter.file}`);
            }
            const content = fs.readFileSync(chapPath, 'utf8');
            chapter.content = content;
        }
    }

    // 3. Load style.css, script.js, and index.html
    if (!fs.existsSync(stylePath)) throw new Error('style.css not found!');
    if (!fs.existsSync(scriptPath)) throw new Error('script.js not found!');
    if (!fs.existsSync(indexPath)) throw new Error('index.html not found!');

    const styleContent = fs.readFileSync(stylePath, 'utf8');
    const scriptContent = fs.readFileSync(scriptPath, 'utf8');
    let htmlContent = fs.readFileSync(indexPath, 'utf8');

    // 4. Inline CSS and JS into HTML
    // Replace stylesheet link
    const cssPlaceholder = '<link rel="stylesheet" href="style.css">';
    if (!htmlContent.includes(cssPlaceholder)) {
        throw new Error('Could not find stylesheet link in index.html');
    }
    htmlContent = htmlContent.replace(
        cssPlaceholder, 
        `<style>\n${styleContent}\n</style>`
    );

    // Replace data.js script link
    const dataPlaceholder = '<script src="data.js"></script>';
    if (!htmlContent.includes(dataPlaceholder)) {
        throw new Error('Could not find data.js script tag in index.html');
    }
    const inlineData = `const NOVELS_DATA = ${JSON.stringify(novels, null, 2)};`;
    htmlContent = htmlContent.replace(
        dataPlaceholder,
        `<script>\n${inlineData}\n</script>`
    );

    // Replace script.js script link
    const scriptPlaceholder = '<script src="script.js"></script>';
    if (!htmlContent.includes(scriptPlaceholder)) {
        throw new Error('Could not find script.js script tag in index.html');
    }
    htmlContent = htmlContent.replace(
        scriptPlaceholder,
        `<script>\n${scriptContent}\n</script>`
    );

    // 5. Write out the final single-file embed.html
    fs.writeFileSync(outputPath, htmlContent, 'utf8');
    console.log(`\n🎉 Successfully generated self-contained embed.html!`);
    console.log(`Size: ${(fs.statSync(outputPath).size / 1024).toFixed(2)} KB`);
    console.log(`You can now run or share embed.html as a single standalone file.`);
    process.exit(0);
} catch (e) {
    console.error('\n❌ Error compiling embed:', e.message);
    process.exit(1);
}
