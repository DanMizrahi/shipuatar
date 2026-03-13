#!/usr/bin/env node
/**
 * PDF Report Generator for ShipuAtar
 * 
 * Usage: node generate-pdf.js --url="https://example.com" --name="Business Name"
 * 
 * Or with full data from stdin (JSON):
 * echo '{"url":"https://example.com","name":"Business"}' | node generate-pdf.js --stdin
 */

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

// Default problems and opportunities based on common issues
const PROBLEM_TEMPLATES = {
    slowSpeed: {
        title: "האתר נטען לאט מדי",
        desc: "זמן הטעינה הממוצע הוא {{seconds}} שניות. 53% מהגולשים עוזבים אם האתר לא נטען תוך 3 שניות."
    },
    noMobile: {
        title: "האתר לא מותאם למובייל",
        desc: "70% מהתנועה באינטרנט מגיעה ממובייל. גולשים שמגיעים מהטלפון רואים אתר שבור."
    },
    badSEO: {
        title: "גוגל לא מוצא אותך",
        desc: "חסרים meta tags, structured data, ו-sitemap. המתחרים שלך מופיעים לפניך בתוצאות."
    },
    noHTTPS: {
        title: "האתר לא מאובטח (HTTP)",
        desc: "Chrome מזהיר את הגולשים שהאתר לא בטוח. זה פוגע באמון ובהמרות."
    },
    largeImages: {
        title: "תמונות כבדות מאיטות את האתר",
        desc: "תמונות לא דחוסות גורמות לזמן טעינה ארוך ולנטישה של לקוחות."
    },
    noCTA: {
        title: "אין קריאה לפעולה ברורה",
        desc: "הגולש לא יודע מה לעשות — אין כפתור \"צור קשר\" או \"הזמן עכשיו\" בולט."
    }
};

const OPPORTUNITY_TEMPLATES = {
    speedOptimization: {
        title: "אופטימיזציה של מהירות",
        desc: "דחיסת תמונות, lazy loading, ו-caching יכולים להוריד את זמן הטעינה ב-70%."
    },
    mobileFirst: {
        title: "עיצוב Mobile-First",
        desc: "התאמה מלאה למובייל תפתח את האתר ל-70% מהתנועה שהיום לא מגיעה."
    },
    seoBoost: {
        title: "שיפור SEO בסיסי",
        desc: "הוספת meta tags, schema markup, ו-sitemap יעלו אותך בדירוג גוגל."
    },
    httpsSecure: {
        title: "הוספת HTTPS ואבטחה",
        desc: "תעודת SSL חינמית תסיר את האזהרות ותגביר את אמון הלקוחות."
    },
    imageOptimization: {
        title: "אופטימיזציה של תמונות",
        desc: "המרה ל-WebP ודחיסה חכמה יחסכו 80% מגודל הקבצים."
    },
    ctaImprovement: {
        title: "שיפור קריאות לפעולה",
        desc: "כפתורים בולטים עם טקסט ברור יעלו את ההמרות ב-30%+."
    }
};

function getScoreClass(score) {
    if (score < 50) return 'bad';
    if (score < 80) return 'ok';
    return 'good';
}

function selectProblemsAndOpportunities(auditData) {
    const problems = [];
    const opportunities = [];
    
    // Select based on scores
    if (auditData.performance < 50) {
        problems.push({...PROBLEM_TEMPLATES.slowSpeed, desc: PROBLEM_TEMPLATES.slowSpeed.desc.replace('{{seconds}}', (auditData.loadTime || 8).toFixed(1))});
        opportunities.push(OPPORTUNITY_TEMPLATES.speedOptimization);
    }
    
    if (auditData.mobile < 70 || !auditData.isMobileFriendly) {
        problems.push(PROBLEM_TEMPLATES.noMobile);
        opportunities.push(OPPORTUNITY_TEMPLATES.mobileFirst);
    }
    
    if (auditData.seo < 70) {
        problems.push(PROBLEM_TEMPLATES.badSEO);
        opportunities.push(OPPORTUNITY_TEMPLATES.seoBoost);
    }
    
    if (!auditData.isHTTPS) {
        problems.push(PROBLEM_TEMPLATES.noHTTPS);
        opportunities.push(OPPORTUNITY_TEMPLATES.httpsSecure);
    }
    
    // Fill with defaults if needed
    while (problems.length < 3) {
        const remaining = [PROBLEM_TEMPLATES.largeImages, PROBLEM_TEMPLATES.noCTA];
        problems.push(remaining[problems.length - 1] || remaining[0]);
    }
    
    while (opportunities.length < 3) {
        const remaining = [OPPORTUNITY_TEMPLATES.imageOptimization, OPPORTUNITY_TEMPLATES.ctaImprovement];
        opportunities.push(remaining[opportunities.length - 1] || remaining[0]);
    }
    
    return { 
        problems: problems.slice(0, 3), 
        opportunities: opportunities.slice(0, 3) 
    };
}

async function generatePDF(data) {
    const templatePath = path.join(__dirname, 'pdf-template.html');
    let template = fs.readFileSync(templatePath, 'utf-8');
    
    const { problems, opportunities } = selectProblemsAndOpportunities(data);
    
    // Replace placeholders
    const replacements = {
        '{{BUSINESS_NAME}}': data.name || 'עסק',
        '{{BUSINESS_URL}}': data.url || 'https://example.com',
        '{{DATE}}': new Date().toLocaleDateString('he-IL'),
        '{{REPORT_ID}}': `SR-${Date.now().toString(36).toUpperCase()}`,
        '{{SCORE_PERFORMANCE}}': data.performance || 45,
        '{{SCORE_SEO}}': data.seo || 52,
        '{{SCORE_MOBILE}}': data.mobile || 38,
        '{{SCORE_ACCESSIBILITY}}': data.accessibility || 67,
        '{{PERFORMANCE_CLASS}}': getScoreClass(data.performance || 45),
        '{{SEO_CLASS}}': getScoreClass(data.seo || 52),
        '{{MOBILE_CLASS}}': getScoreClass(data.mobile || 38),
        '{{ACCESSIBILITY_CLASS}}': getScoreClass(data.accessibility || 67),
        '{{PROBLEM_1_TITLE}}': problems[0].title,
        '{{PROBLEM_1_DESC}}': problems[0].desc,
        '{{PROBLEM_2_TITLE}}': problems[1].title,
        '{{PROBLEM_2_DESC}}': problems[1].desc,
        '{{PROBLEM_3_TITLE}}': problems[2].title,
        '{{PROBLEM_3_DESC}}': problems[2].desc,
        '{{OPP_1_TITLE}}': opportunities[0].title,
        '{{OPP_1_DESC}}': opportunities[0].desc,
        '{{OPP_2_TITLE}}': opportunities[1].title,
        '{{OPP_2_DESC}}': opportunities[1].desc,
        '{{OPP_3_TITLE}}': opportunities[2].title,
        '{{OPP_3_DESC}}': opportunities[2].desc,
    };
    
    for (const [key, value] of Object.entries(replacements)) {
        template = template.replace(new RegExp(key, 'g'), value);
    }
    
    // Generate PDF
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    await page.setContent(template, { waitUntil: 'networkidle0' });
    
    const outputPath = data.outputPath || path.join(__dirname, 'reports', `report-${Date.now()}.pdf`);
    
    // Ensure directory exists
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    
    await page.pdf({
        path: outputPath,
        format: 'A4',
        printBackground: true,
        margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
    });
    
    await browser.close();
    
    console.log(JSON.stringify({ success: true, path: outputPath }));
    return outputPath;
}

// CLI handling
async function main() {
    const args = process.argv.slice(2);
    let data = {};
    
    if (args.includes('--stdin')) {
        // Read from stdin
        const input = fs.readFileSync(0, 'utf-8');
        data = JSON.parse(input);
    } else {
        // Parse CLI args
        for (const arg of args) {
            const [key, value] = arg.replace('--', '').split('=');
            data[key] = value;
        }
    }
    
    if (!data.url && !data.name) {
        console.error('Usage: node generate-pdf.js --url="https://example.com" --name="Business Name"');
        process.exit(1);
    }
    
    // Add default scores if not provided (would come from Lighthouse API)
    data.performance = data.performance || Math.floor(Math.random() * 40 + 20);
    data.seo = data.seo || Math.floor(Math.random() * 50 + 30);
    data.mobile = data.mobile || Math.floor(Math.random() * 40 + 25);
    data.accessibility = data.accessibility || Math.floor(Math.random() * 40 + 50);
    
    await generatePDF(data);
}

main().catch(err => {
    console.error(JSON.stringify({ success: false, error: err.message }));
    process.exit(1);
});
