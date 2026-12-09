# Cloudflare Pages Deployment Setup for playbeat.digital

## 1. GitHub Secrets Configuration

Go to: `https://github.com/uzzirulzz-cyber/Playbeatstore/settings/secrets/actions`

Add these **Repository Secrets**:

| Secret Name | Value | Source |
|-------------|-------|--------|
| `ELECTRONICFIRST_API_KEY` | Your ElectronicFirst Partner API key | ElectronicFirst Partner Hub |
| `ELECTRONICFIRST_API_BASE` | `https://www.electronicfirst.com/partners/api/v1` | Fixed |
| `PAYPAL_ENV` | `sandbox` or `live` | PayPal Developer Dashboard |
| `PAYPAL_CLIENT_ID` | Your PayPal REST API Client ID | PayPal Developer Dashboard |
| `PAYPAL_CLIENT_SECRET` | Your PayPal REST API Secret | PayPal Developer Dashboard |
| `RAPID_ENV` | `TEST` or `LIVE` | Rapid Gateway Merchant Portal |
| `RAPID_BASE_URL` | `https://secure.rapid-gateway.com` | Fixed |
| `RAPID_MERCHANT_ID` | Your Rapid Merchant ID | Rapid Gateway Merchant Portal |
| `RAPID_CLIENT_ID` | Your Rapid OAuth2 Client ID | Rapid Gateway Merchant Portal |
| `RAPID_CLIENT_SECRET` | Your Rapid OAuth2 Client Secret | Rapid Gateway Merchant Portal |
| `RAPID_SIGNING_SALT` | Your Rapid HMAC signing salt | Rapid Gateway Merchant Portal |
| `USD_TO_PKR_RATE` | `278.5` | Your preferred rate |
| `APP_URL` | `https://playbeat.digital` | Your domain |
| `PORT` | `3000` | Fixed |
| `ADMIN_PASSWORD` | `Playbeat@Admin2026` | Change this! |
| `CLOUDFLARE_API_TOKEN` | Your Cloudflare API token | Cloudflare Dashboard → My Profile → API Tokens |
| `CLOUDFLARE_ACCOUNT_ID` | `334b708ffc14a0b4d48ebfa47634b423` | Cloudflare Dashboard → Workers & Pages |

**⚠️ Generate a NEW Cloudflare API Token** with these permissions:
- Account → Cloudflare Pages → Edit
- Account → Account Settings → Read
- Zone → DNS → Edit (for custom domain)

## 2. Create Cloudflare Pages Project

1. Go to: `https://dash.cloudflare.com/pages`
2. Click **"Create a project"** → **"Connect to Git"**
3. Select GitHub → `uzzirulzz-cyber/Playbeatstore`
4. Configure build settings:
   - **Project name**: `playbeat-digital`
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Root directory**: `/` (leave empty)
5. Click **"Save and Deploy"**

## 3. Add Environment Variables in Cloudflare Pages

After first deploy, go to: **Settings → Environment variables**

Add these for **Production** and **Preview**:

| Variable | Value |
|----------|-------|
| `ELECTRONICFIRST_API_KEY` | Your API key |
| `ELECTRONICFIRST_API_BASE` | `https://www.electronicfirst.com/partners/api/v1` |
| `PAYPAL_ENV` | `sandbox` |
| `PAYPAL_CLIENT_ID` | Your PayPal Client ID |
| `PAYPAL_CLIENT_SECRET` | Your PayPal Secret |
| `RAPID_ENV` | `TEST` |
| `RAPID_BASE_URL` | `https://secure.rapid-gateway.com` |
| `RAPID_MERCHANT_ID` | Your Merchant ID |
| `RAPID_CLIENT_ID` | Your Rapid Client ID |
| `RAPID_CLIENT_SECRET` | Your Rapid Client Secret |
| `RAPID_SIGNING_SALT` | Your Rapid Signing Salt |
| `USD_TO_PKR_RATE` | `278.5` |
| `APP_URL` | `https://playbeat.digital` |
| `ADMIN_PASSWORD` | Your secure admin password |

## 4. Configure Custom Domain: playbeat.digital

1. In Cloudflare Pages project → **Custom domains**
2. Click **"Set up a custom domain"**
3. Enter: `playbeat.digital`
4. Cloudflare will add DNS records automatically (since domain is on Cloudflare)
5. Wait for SSL certificate provisioning (usually < 5 min)

## 5. Set Up R2 Bucket for Assets (Optional)

```bash
# Create R2 bucket
wrangler r2 bucket create playbeat-assets
wrangler r2 bucket create playbeat-assets-preview

# Create KV namespace for ElectronicFirst cache
wrangler kv namespace create ELECTRONICFIRST_CACHE
wrangler kv namespace create ELECTRONICFIRST_CACHE --preview
```

Update `wrangler.toml` with the returned IDs.

## 6. Test ElectronicFirst Sync Locally

```bash
cd storefulhistorylnew
cp .env.example .env
# Edit .env with your ElectronicFirst API key
npm run dev
# Visit http://localhost:3000/admin
# Click "Sync ElectronicFirst" button
```

## 7. Automatic Deployments

Every push to `main` branch triggers:
1. GitHub Actions builds the project
2. Deploys to Cloudflare Pages
3. Updates `playbeat.digital` automatically

## 8. Monitoring

- **Cloudflare Pages**: `https://dash.cloudflare.com/pages` → `playbeat-digital`
- **GitHub Actions**: `https://github.com/uzzirulzz-cyber/Playbeatstore/actions`
- **Analytics**: Cloudflare Web Analytics (enable in Pages settings)

## Quick Commands

```bash
# Local development
npm run dev

# Production build
npm run build

# Preview build locally
npm run preview

# Deploy manually via Wrangler (if needed)
npx wrangler pages deploy dist --project-name=playbeat-digital
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Build fails | Check GitHub Actions logs for missing secrets |
| 404 on refresh | Ensure `_redirects` file is in `public/` |
| API calls fail | Verify environment variables in Cloudflare Pages settings |
| Custom domain not working | Check DNS tab in Cloudflare for `playbeat.digital` CNAME |
| ElectronicFirst sync fails | Verify API key and base URL in `.env` / Pages env vars |