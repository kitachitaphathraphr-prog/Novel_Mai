const fs = require('fs');
const path = require('path');

const novelsJsonPath = path.join(__dirname, 'Content/novels.json');
const outputPath = path.join(__dirname, 'data.js');

try {
    console.log('Reading Content/novels.json...');
    if (!fs.existsSync(novelsJsonPath)) {
        throw new Error('Content/novels.json file not found! Make sure you are in the project root directory.');
    }
    const novels = JSON.parse(fs.readFileSync(novelsJsonPath, 'utf8'));

    for (const novel of novels) {
        console.log(`Processing novel: ${novel.title}`);
        for (const chapter of novel.chapters) {
            const chapPath = path.join(__dirname, chapter.file);
            console.log(`  Reading chapter file: ${chapter.file}`);
            if (!fs.existsSync(chapPath)) {
                throw new Error(`Chapter file not found: ${chapter.file}`);
            }
            const content = fs.readFileSync(chapPath, 'utf8');
            chapter.content = content;
        }
    }

    const dataJsContent = `// Novel Project Database - Local in-memory storage to bypass browser CORS on file:// protocol
const NOVELS_DATA = ${JSON.stringify(novels, null, 2)};
`;

    fs.writeFileSync(outputPath, dataJsContent, 'utf8');
    console.log(`\n🎉 Successfully generated data.js!`);
    console.log(`You can now double-click index.html to read your novels offline.`);
    process.exit(0);
} catch (e) {
    console.error('\n❌ Error compiling database:', e.message);
    process.exit(1);
}
