# 320 Sunny Estate website: how to put it online

The finished website is the **`site`** folder. Everything in it is ready to upload.

> **Important, 7 November 2026:** each website now has about 28,500 pages and 1 GB of files. Dragging the folder onto Netlify is no longer practical. Publish with the daily update instead: see `.github/workflows/update-listings.yml` (it publishes Website 2). Claude will guide you through it once you have chosen a website.

## 1. Before publishing

Nothing is needed. Nataliya's phone, WhatsApp, email and photo are already on the site, so go straight to step 2.

If a detail changes later, edit `config.js` and rebuild the site in Terminal:

```bash
cd "/Users/admin/Downloads/Cowork task Master dissertation introduction 2026-10-01/320-sunny-estate-website" && ~/.local/node/bin/node build.js
```

## 2. Publish on Netlify (free)

1. Create a free account at https://app.netlify.com/signup. Sign up with email or GitHub.
2. Go to **Add new project → Deploy manually**. You can also use https://app.netlify.com/drop.
3. Drag the **`site`** folder onto the page. After a few seconds the site is live at an address like `random-name-123.netlify.app`.
4. Go to **Project configuration → Change project name** and enter `320sunnyestate`. The address becomes `320sunnyestate.netlify.app`.
5. **Turn on the contact forms:** go to **Forms → Enable form detection**, then drag the `site` folder in again. Netlify only finds the forms on a deploy made after detection is switched on.
6. **Get requests by email:** go to **Project configuration → Notifications → Emails and webhooks → Form submission notifications → Add notification → Email** and enter Nataliya's email.

Every request from the website arrives by email and is also listed under **Forms** in Netlify. The free plan includes 100 form submissions a month.

**If the name `320sunnyestate` is taken:** pick another name, put the new address in `siteUrl` in `config.js`, rebuild and upload again. Search engines use that address.

## 3. Connect your own domain (optional)

1. Buy or claim the domain. The GitHub Student Developer Pack may include a free one for a year.
2. In Netlify, go to **Domain management → Add a domain** and follow the DNS steps.
3. Put the new address in `siteUrl` in `config.js`, rebuild, and upload the `site` folder again.

## 4. Get found on Google (free)

1. **Google Search Console** (https://search.google.com/search-console): add the site, verify it, then under **Sitemaps** submit `sitemap.xml`.
2. **Google Business Profile** (https://business.google.com): create a profile for "320 Sunny Estate – Nataliya Kashkanova" as a real estate agency in Alicante, with phone, website, photos and opening hours. For searches like "inmobiliaria Alicante" or "real estate agent Torrevieja", this matters more than anything else.
3. **Bing Webmaster Tools** (https://www.bing.com/webmasters): import from Search Console in one click.
4. **Yandex Webmaster** (https://webmaster.yandex.com): useful for Russian-speaking searchers; submit the same sitemap.
5. Put the website link in the Instagram bio and link to individual property pages from posts and stories.

## 5. Updating listings

Hand-written listings are in `data/listings.js`. All others are created in `data/listings-more.json` by `sync/fetch_sources.py` and `sync/merge.py`. Both use `data/source.json` for prices, sizes and photos. After any change, run `node build.js` again and drag the `site` folder onto Netlify (**Deploys → drag and drop**).

`listing-sources.txt` lists the original page for each listing, so you can check prices and availability. Prices were last checked on 5 November 2026.
