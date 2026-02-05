
const fs = require('fs');
const https = require('https');

// Config
const SQL_FILES = [
    'backend/src/main/resources/db/migration/V5__seed_musinsa_data.sql',
    'backend/src/main/resources/db/migration/V7__seed_clothes_data.sql'
];
const MIGRATION_FILE = 'backend/src/main/resources/db/migration/V19__fix_broken_images.sql';
const BATCH_SIZE = 20; // Parallel requests count
const TIMEOUT = 5000;

// Helper to fetch URL content
function fetchUrl(url, method = 'GET') {
    return new Promise((resolve, reject) => {
        const req = https.request(url, {
            method: method,
            timeout: TIMEOUT,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        }, (res) => {
            if (method === 'HEAD') {
                res.resume(); // consume body
                resolve({ status: res.statusCode });
                return;
            }

            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ status: res.statusCode, data }));
        });

        req.on('error', reject);
        req.on('timeout', () => {
            req.destroy();
            reject(new Error('Timeout'));
        });
        req.end();
    });
}

// Scrape logic
async function scrapeImageUrl(goodsNo) {
    const productUrl = `https://www.musinsa.com/products/${goodsNo}`;
    try {
        const { status, data } = await fetchUrl(productUrl);
        if (status !== 200) return null;

        // Simple regex to extract og:image
        // <meta property="og:image" content="..."
        // <meta id="fbOgImage" property="og:image" content="..."

        // We look for property="og:image" and capture content
        const match = data.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i);
        if (match && match[1]) {
            return match[1];
        } else {
            // Try alternate order: content="..." property="og:image"
            const match2 = data.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i);
            if (match2 && match2[1]) return match2[1];
        }
        return null;
    } catch (e) {
        // console.error(`Error scraping ${goodsNo}: ${e.message}`);
        return null;
    }
}

async function main() {
    console.log('1. Scan for URLs in SQL files...');
    const urlMap = new Map(); // url -> { files: [], goodsNo: string }

    // Regex to capture full INSERT/UPDATE lines to find goods_no if possible, 
    // or just assume we can extract from URL context.
    // However, V5 and V7 have consistent INSERT format: 
    // ... VALUES ('goods_no', ... , 'image_url') ...

    // We will extract unique URLs first.
    // Then we need to associate them with goods_no?
    // Actually, the easiest way to identify the goods_no is from the URL pattern:
    // .../goods_img/yyyyMMdd/goods_no/... 
    // e.g. https://image.msscdn.net/images/goods_img/20240801/4290225/... -> 4290225

    const urlRegex = /\'(https:\/\/image\.msscdn\.net\/[^\']+)\'/g;

    for (const file of SQL_FILES) {
        if (!fs.existsSync(file)) continue;
        const content = fs.readFileSync(file, 'utf8');
        let match;
        while ((match = urlRegex.exec(content)) !== null) {
            const url = match[1];
            if (!urlMap.has(url)) {
                // Try to extract goods_no from URL
                // Pattern: /images/goods_img/date/GOODS_NO/
                const parts = url.split('/');
                let goodsNo = null;
                // typically [..., 'goods_img', '20240801', '4290225', ...]
                // Find 'goods_img' index and take + 2
                const idx = parts.indexOf('goods_img');
                if (idx !== -1 && parts.length > idx + 2) {
                    goodsNo = parts[idx + 2];
                }

                urlMap.set(url, { goodsNo, originalUrl: url });
            }
        }
    }

    console.log(`Found ${urlMap.size} unique image URLs.`);

    console.log('2. Check for broken links...');
    const brokenItems = [];
    const urls = Array.from(urlMap.values());

    for (let i = 0; i < urls.length; i += BATCH_SIZE) {
        const batch = urls.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map(async (item) => {
            try {
                const res = await fetchUrl(item.originalUrl, 'HEAD');
                if (res.status !== 200) {
                    process.stdout.write('x');
                    brokenItems.push(item);
                } else {
                    process.stdout.write('.');
                }
            } catch (e) {
                process.stdout.write('E');
                brokenItems.push(item); // Treat network error as potentially broken or re-check? We'll assume broken for now.
            }
        }));
    }
    console.log(`\nFound ${brokenItems.length} broken links.`);

    if (brokenItems.length === 0) {
        console.log("No broken links found. Exiting.");
        return;
    }

    console.log('3. Scrape valid images from Musinsa...');
    const updates = [];
    const cannotFix = [];

    for (let i = 0; i < brokenItems.length; i += 5) { // Smaller batch for scraping to be nice
        const batch = brokenItems.slice(i, i + 5);
        await Promise.all(batch.map(async (item) => {
            if (!item.goodsNo) {
                cannotFix.push(item.originalUrl);
                process.stdout.write('?');
                return;
            }

            const newUrl = await scrapeImageUrl(item.goodsNo);
            if (newUrl && newUrl !== item.originalUrl) {
                updates.push({ oldUrl: item.originalUrl, newUrl });
                process.stdout.write('O');
            } else {
                cannotFix.push(item.originalUrl);
                process.stdout.write('F');
            }
        }));
        // moderate delay
        await new Promise(r => setTimeout(r, 500));
    }

    console.log(`\nReady to generate migration. Fixable: ${updates.length}, Unfixable: ${cannotFix.length}`);

    if (updates.length > 0) {
        console.log(`Generating ${MIGRATION_FILE}...`);
        let sqlContent = `-- Fix broken image URLs detected on ${new Date().toISOString()}\n`;
        sqlContent += `-- Scraped from Musinsa product pages\n\n`;

        updates.forEach(update => {
            // Need to update both tables just in case? Or do we know which table?
            // The items might be in musinsa_products OR clothes (or both via duplicates).
            // Safe to run update on both tables where image_url matches.
            // Note: Update logic needs to be careful not to break unique constraints if any, but replacing broken URL with valid one is usually safe.

            sqlContent += `-- Replacing broken URL for goods\n`;
            sqlContent += `UPDATE musinsa_products SET image_url = '${update.newUrl}' WHERE image_url = '${update.oldUrl}';\n`;
            sqlContent += `UPDATE clothes SET image_url = '${update.newUrl}' WHERE image_url = '${update.oldUrl}';\n`;
        });

        fs.writeFileSync(MIGRATION_FILE, sqlContent);
        console.log(`Migration file created: ${MIGRATION_FILE}`);
    }

    if (cannotFix.length > 0) {
        console.log("Could not find replacements for:");
        console.log(cannotFix.join('\n'));
        fs.writeFileSync('unfixable_urls.txt', cannotFix.join('\n'));
    }
}

main();
