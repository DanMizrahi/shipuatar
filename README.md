# שיפואתר - Website Renovation Service

Automated website audit and renovation service for $250.

## Flow

1. **Scrape** - Find businesses with websites on Google Maps (Apify)
2. **Audit** - Check their site speed, SEO, mobile (Google Lighthouse)
3. **PDF** - Generate personalized report with problems & opportunities
4. **WhatsApp** - Send report via WATI API
5. **Payment** - Stripe checkout
6. **Delivery** - Renovate website in 48 hours

## Landing Page

Live at: https://danmizrahi.github.io/shipuatar/

## PDF Generator

```bash
npm install
node generate-pdf.js --url="https://example.com" --name="Business Name"
```

Or with full audit data:

```bash
echo '{"url":"https://example.com","name":"Business","performance":35,"seo":42,"mobile":28}' | node generate-pdf.js --stdin
```

## n8n Integration

The PDF generator can be called from n8n using the Execute Command node:

```
cd /path/to/shipuatar && echo '{{JSON.stringify($json)}}' | node generate-pdf.js --stdin
```

## Structure

- `index.html` - Landing page
- `pdf-template.html` - PDF report template
- `generate-pdf.js` - PDF generator script
- `reports/` - Generated PDF reports

## Tech Stack

- Apify - Google Maps scraping
- Google Lighthouse - Site audits
- Puppeteer - PDF generation
- WATI - WhatsApp API
- Stripe - Payments
- n8n - Workflow automation
