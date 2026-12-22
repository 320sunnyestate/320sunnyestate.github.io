# Property check: site compared with the source websites

Checked on 5 November 2026 against the live pages on positivhouse.com and terrasun-spain.com. All 55 source listings behind the site were downloaded again and compared. Corrections apply to Website 1 and Website 2, which share the same data. `listing-sources.txt` links each property to its original page.

## Matched with no errors

- **Prices, bedrooms, bathrooms, sizes and plot sizes:** all 55 match the source exactly.
- **Availability:** every page still loads. All 24 Positiv House listings show "En venta". Of the Terrasun listings, only one is marked reserved, and it was already left off the site.
- **Photos:** each photo comes from that property's own page. No property shows another property's photos.

## Text corrected (my own wording was wrong or unsupported)

| Property | What was wrong | Now says |
|---|---|---|
| Calpe studio | Listed a "tourist rental licence"; the source does not say it has one | Licence removed. Added second line, partial sea views, parking, furnished, lift |
| Relleu apartments | Described simply as modern apartments with a pool, 13 km from the coast | Converted from unused commercial premises, no lift, a children's pool, about 14 km from the coast |
| Finestrat tourist apartments | "Rental income from day one" | Managed by one company; owners can use their apartment up to 4 months a year; no lift |
| Finestrat penthouse | "Buyers can still choose finishes" (not in the source) | Removed; shared facilities added |
| Calpe penthouse | Vague location and facilities | 400 m from Levante beach, 100 m from Las Salinas park, 3,400 m² of shared areas |
| Torrevieja, Playa del Cura | Parking shown as included | Parking at extra cost; 12 homes; rooftop pool and solarium |
| Torrevieja, Acequión | Shown as furnished | Only the kitchen is described as furnished |
| Torrevieja centre (46 m²) | Shown as furnished | Furnished removed; heated glass-roofed rooftop pool added |
| Torrevieja studios | "Easy to rent out", "most affordable" (not in the source) | Removed; two pools, sauna and optional parking added |
| Torrevieja, 200 m from beach | Shown as furnished | Removed: the source only says "as shown in the photos" |
| Torrevieja, east-facing | Missing details | Glazed terrace, 1.8 m² storage room, furniture included |
| Alicante, Benacantil | Did not say there is no lift | Fourth floor without a lift |
| Alicante, Altozano | "Needs renovation, reflected in the price" | "May need renovation", no heating |
| Alicante centre | "Old town" | City centre, as in the source |
| Manilva, La Duquesa | "Nine units available" | "Nine units listed": there may be more |
| Manilva Los Hidalgos, Benahavís | Features missing | Parking, air conditioning, gated, spa, gym, security added |
| Areas page, Relleu | "20 minutes by car" (not in the source) | Removed; distance corrected to about 14 km |

## Two developments added

I had wrongly treated these as duplicates. Their prices match another listing, but the details differ, so they now appear separately. Nataliya can confirm whether they are the same buildings.

- Relleu, 14 apartments, handover December 2027
- Torrevieja, 20 homes, 500 m from the sea, handover September 2027

That brought the site to 38 properties, before the additions below.

## Questions for Nataliya

These are unclear in the sources themselves, so they are shown as listed or as my best reading.

1. **Bétera villa:** the source does not say new build or resale. The site says resale.
2. **Villajoyosa penthouse and San Juan villa:** shown as new build because the photos are architects' renders. The text does not state it.
3. **Marbella villa:** the source says 2 bedrooms for 844 m², which looks wrong.
4. **Fuengirola apartment:** the source says 1 bedroom and 133 m², which looks high.
5. **Marbella golf apartments:** the 4-bedroom unit is 253 m², but the source says the development goes up to 199 m².
6. **Torrevieja near the lagoons:** the source shows 1 bathroom, but its text says homes have 2 or 3.
7. **Handover dates already past:** Benidorm Poniente (August 2026) and Torrevieja centre (July 2026) still show these dates on the source.
8. **Her services:** the home and About pages say her fee is paid by the seller or developer, that she replies the same day, and that she checks every home. Her Instagram only confirms the 0% buyer commission, so she should confirm the rest.

## Update, 7 November 2026: all properties added

The earlier sections describe the first 38 properties. Both websites now hold **7,127 properties**, from Positiv House, Terrasun and the 9 links supplied.

| Step | Count |
|---|---|
| Listed by Positiv House | 3,014 |
| Listed by Terrasun | 5,867 |
| Removed as duplicates | 1,693 |
| Terrasun, reserved or sold | 29 |
| Terrasun, page cannot be opened | 23 |
| Terrasun, same reference listed twice | 1 |
| Positiv House, no photos | 1 |
| On both websites, with the 9 supplied properties | **7,127** |

Some developments written by hand combine several units on one page, so the numbers above do not add up exactly to 7,127.

### Duplicates

Every removed listing is in `duplicates-removed.csv`, with links to the removed and the kept listing.

- 530: same town, rooms, size and price at both agencies.
- 144: same rooms, size and price at both agencies, with the town named differently.
- 683: both agencies, same town and rooms, price within 1% and size within 5%. These are the ones to review first.
- 15: both agencies, same price, rooms and town, with no size given.
- 321: same agency, identical details. Many are probably separate units in one building that look the same to a client, so only one is shown.

A random sample of 24 removed pairs was compared by photo. They showed the same building or development, but the method compares details rather than photographs, so a few mistakes are possible in either direction.

### Checks

- All 7,081 generated listings were compared with the downloaded data on both websites: price, bedrooms and first photo, with no differences.
- A live sample of 30 listings matched the agency pages on price.
- 28,540 listed pages passed the audit for titles, descriptions, language tags, one main heading and structured data. There are no duplicate titles and no broken links.
- No agency names appear in the visible text of the main pages or of the property page sampled.
- No long-term rentals were found.

### Listings left out

- **23 Terrasun pages, all in Almería:** the addresses loop on Terrasun's own site in every language tried. Ask Terrasun about references 35396, 35910, 37030, 37031, 37033, 37251, 38960, 43481, 43820, 45832, 45833, 45834, 45835, 45836, 45998, 45999, 46000, 46694, 46695, 46696, 46697, 46703, 47361.
- **Positiv House:** one listing has no photos.
- **Removed from the hand-written listings:** the new apartments near the La Mata lagoons in Torrevieja are now marked reserved on Terrasun.

### The 9 supplied properties

On 16 November 2026 the user asked for the numbers in each written description to be used wherever the source page contradicts itself. All 9 pages were re-read that day: prices are unchanged and all 9 are still for sale.

| Property | Facts list on the source page | Written description (used on the websites) |
|---|---|---|
| Castalla | 1 bedroom | 2 bedrooms, 2 bathrooms, 65 m² |
| Jávea | 1 bedroom | 3 bedrooms, 2 bathrooms, 137 m² |
| Benidorm old town | 2 bedrooms | 4 bedrooms, 2 bathrooms, 118 m² |
| El Chaparral, Torrevieja | 5 bedrooms, 5 bathrooms, 448 m² | 4 bedrooms, 4 bathrooms, 320 m², plot about 805 m² |
| La Zenia | 1 bedroom, 3 bathrooms, 700 m² (idealista: 3 bedrooms, 700 m² built) | 420 m² built on a 700 m² plot, 4 bathrooms, 2 master suites; 3 bedrooms kept from idealista |
| Altea la Vella | 2 bedrooms, 4 bathrooms, 397 m² | Main villa of more than 600 m², master suites; now shown as 600 m² |
| Calpe premises, bar, restaurant | no conflict | 55 m², 80 m² with 3 toilets, 145 m² |

### Other points

- About 7,000 listings use short descriptions built from the agency's own fields, not hand-written text.
- Town names in Ukrainian and Russian are generated for less common towns, so a few may need correcting.
- Almost all photos load from the agencies' own servers, so they disappear if an agency removes them.
- 42 Almería homes had broken Ukrainian addresses and were read from Terrasun's Spanish pages.

## Update, 16 November 2026: agency logos, dead photos and withdrawn listings

- All 67,687 listing photos were downloaded in a small size and compared. The only agency logo among them is the Grupo Terrasun logo, found 83 times in 57 listings. All 83 are removed from both websites. Floor plans, site plans and building renders are kept.
- 839 photos no longer exist on the agencies' servers. They belonged to 116 listings, and all 116 have been withdrawn by the agencies: the 74 Terrasun pages now redirect to Terrasun's general listings page, and the 42 Positiv House listings are marked "unlisted" (last received from their feed on 29 October). These 116 listings are removed.
- One more listing (CS-43553) had only the logo as its photo, so it no longer appears.
- Both websites now show 7,010 properties.
- The blocked photos are listed in `data/blocked-images.json`. `sync/check_images.py` now runs in the daily update before the merge: it checks every new photo once and blocks any picture that matches the logo, and any photo that no longer exists.
- Positiv House's public list has dropped from 3,014 to 2,399 properties since 7 November. The daily update will remove the withdrawn ones once it is switched on, or a full refresh can be run before publishing.

## Full refresh, 16 November 2026

Both agencies were downloaded again in full, and both websites were rebuilt from that download.

| | Count |
|---|---|
| Positiv House, listed today | 2,399 (3,014 on 7 November) |
| Terrasun, property pages today | 5,889, of which 5,866 could be read |
| Terrasun, reserved or sold | 20 |
| Duplicates removed | 2,125 (1,395 exact across agencies, 300 exact with the town named differently, 309 near-identical, 6 same price/rooms/town, 115 same agency) |
| Agency logo photos blocked | 109 (Grupo Terrasun) |
| **On both websites** | **6,122** (6,089 generated + 33 hand-written) |

- Positiv House changed the codes of almost all its listings: only 158 of the 3,014 codes from 7 November are still used. Homes listed under new codes appear as new listings.
- 13 hand-written listings are no longer listed under their codes, so they have left the site: the lagoon apartments in Torrevieja, the San Juan villa (OD0001), the Bétera villa, and 10 Costa del Sol developments. Some may be listed again under new Positiv House codes. In that case they appear as generated listings with the agency's current details.
- In 74% of the exact cross-agency duplicates, the two listings share at least one identical photo.
- All 9 supplied properties are still listed (Altea at 600 m²).
- Every generated listing's price on both websites matches today's download.

### After the independent checks (17 November 2026): 5,824 properties

- **23 Vera homes added.** These Terrasun pages redirect to themselves; the downloader now reads them, and addresses with non-Latin letters. 21 of them are listed by Positiv House too, so they appear once.
- **Duplicate rules use photos.** The weaker rules (town named differently, near-identical, same price without a size) now also need a shared photo, unless the price is identical. A new rule catches the same home listed with a different size by each agency: same town, rooms and price within 1%, plus a shared photo. General area photos only count when the price is identical.
- **Both agencies compared the same way.** For both agencies, the first 16 photos are compared, and the province is written the same way ("Costa Almería" = Almería, San Roque = Cádiz).
- **3 pairs confirmed by hand** as the same home are in `data/manual-duplicates.json`.
- **Two uncertain pairs** in Vera are still shown separately: SP1699/CS-62418 and SP1698/CS-74654.
- **Independent check passed.** Nothing from either agency is missing, sampled duplicates are correct, prices match the live sites, both websites are identical, and no logo or missing photo appears.

## Search and branded photos (17 November 2026)

- **Search.** The search ignores accents and letter case, and it knows every town by its name in all four languages plus common local names (`data/town-aliases.json`). For example, "javea", "Xàbia" and "Хавеа" all find Jávea. Towns spelled two ways by the agencies are merged: Jávea Xàbia, Moraira_Teulada, torrelamata la mata, San Juan Alicante and San Juan (Alicante).
- **Branded photos.** The text in all 64,963 photos shown on the websites was read with Apple's text recognition, and all resale photos were read again at full resolution. Every photo with another company's name, logo, website, sale sign or watermark was checked by eye: Real Estate Leader, Visual Estate Studio, Asten Realty, Maria Teresa Realty, Activanza, K&N Elite, Grupo Arai, Lamo Spain, YES! Mallorca Property, Lion Real Estate, LAE Homes, Spanish Property Hub, Rodrigo Homes, Espacio Homes, Binomium, efenou, GC Studio, Decor Studio, a photographer's credit, and a second version of the Grupo Terrasun logo.
  - 220 photos are listed under "branded" in `data/blocked-images.json`, and 111 logo photos under "logos".
  - 10 listings had another agency's watermark on every photo and are no longer shown: MM-73848, MM-83433, MM-67807-D, TN-49017, TN-76869, TN-89411, RV8922YM, RV8393YM, RV0059IMV and RV0060IMV.
  - The 9 supplied properties each keep 10–11 clean photos.
- **Daily update.** It now also reads the text in each new photo (with Tesseract, installed in the workflow) and blocks branded ones.
- **Total:** both websites show 5,819 properties.

## Refresh, 26 November 2026

- **Both agencies downloaded again today:** Positiv House 2,413 and Terrasun 5,905 listings, all read. 30 Terrasun homes are reserved or sold.
- **New photos checked:** 3,702 photos that can appear on the sites were read for agency branding. 7 were blocked (Rodrigo Homes, Grupo Arai, "Background Properties" and a plan with a website address), and no new logos were found.
- **Supplied properties:** the El Chaparral villa (RL-62343) is no longer on Real Estate Leader, as its page redirects to their general listings. It is moved to `data/withdrawn-manual.json` and hidden; move it back to `source-manual.json` to show it again. The other 8 are still listed at the same prices.
- **Websites:** both show 5,841 properties. In a live sample of 40, every home was still for sale at the price shown.

### Independent full check, 26 November 2026: 5,855 properties

- **Every property checked.** An independent agent compared every property on both websites with the agencies' live sites today, in two rounds.
- **First round, 5 price differences and 28 homes wrongly left out.** The Terrasun reader took the crossed-out old price on reduced homes, and read a "reserved" label from another home in the "similar properties" box. Both are fixed in `sync/fetch_sources.py`. A hand-written listing that is for sale again now comes back (`sync/merge.py`), so the Torrevieja lagoon apartments are shown again.
- **Second round, no problems.** Every shown property is live, at the same price: Positiv House 2,315, Terrasun 3,536, Real Estate Leader 8. Every live listing is either shown or a documented duplicate of one that is. The only exclusions are 5 homes reserved or sold, and the listings whose photos all carry another agency's watermark.
- **Withdrawn pages.** The downloader now treats a page that redirects to an agency's general listings as withdrawn. The hand-added Real Estate Leader pages are checked daily too (`manual()`).

## Faint and slanted watermarks, 22 December 2026

- **New check.** All 66,321 photos shown on the website were read again with Apple's text recognition, this time with strong contrast (so pale watermarks stand out) and tilted 40° each way (so diagonal writing becomes level). It also looked for one word repeated across a picture, which is how watermarks usually look. A test on the "TOWN" photo found the word more than 30 times.
- **Checked by eye.** 1,098 photos had some writing; floor plans, legal notes and shop or appliance names (cafés, Siemens, Chanel books, "Velaro Dining" restaurant sign, generic "REAL ESTATE" shop sign in a render) are fine and stay. The rest were looked at one by one.
- **Blocked (40 photos):** Gendo AI watermark (N9953), KARAT watermark (NP-81454), GC Studio logo (SP1850, SP1851), an "amay" company flag with its website (N5904, N6403 and a copy), a Golden Hills "Sales office" sign with phone and email (SP1562, SP1563).
- **Removed homes (3):** watermarked on every photo: TN-25777 ("Realty"), NC9166YM (BergaGonzález) and BN-71451 (WARPOINT, its only 2 photos).
- **Terrasun photos not yet read:** about 2,400 Terrasun photos could not be downloaded from the office Mac (Terrasun refused the connection after the long check). They are read on GitHub's computers by the one-off workflow `.github/workflows/photo-check.yml`.
- **Website:** 5,967 properties.
- **Finished the same day:** the last 682 Terrasun photos were downloaded by GitHub (Terrasun refused the office Mac) and read here: nothing new. One more photo blocked: a Valencia street with an "OLIVARES" agency sign (`pereprodazh-apartamenti-valencia-centro_727846`). 492 photos are now listed as "branded".

## Contact form, 22 December 2026

- FormSubmit stopped delivering (its server timed out, Cloudflare error 522). Requests now go by **Web3Forms** (web3forms.com, account 320sunnydays@gmail.com, free 250 a month, key in `config.js`), with FormSubmit as automatic second try. If both fail, the visitor gets "Send it by WhatsApp" and "Send it by email" buttons with the request already written.
- Later the same day: FormSubmit answered "sent" without delivering, so it was removed. The form now uses Web3Forms only; if it fails, the WhatsApp/email buttons appear. `app.js` and `style.css` carry a version tag (`?v=…`) so browsers load the new copy after each update. Three test messages sent from the live site were accepted by Web3Forms (HTTP 200).
- After a request is sent, the form now shows a "Send it on WhatsApp too" button (4 languages) with the whole request already written, so the client can send the same request to Nataliya's WhatsApp in one tap. The request itself always arrives by email.
- Evening, 22 December: the real cause of "sent but never arrived". The hidden anti-spam field was labelled "Company", Chrome autofill filled it, and the page then showed "sent" without sending. Replaced by Web3Forms' botcheck tick box (hidden, never autofilled); the page no longer drops anything itself. Each request email now has its own subject (name · request · reply by … · time) so Gmail never stacks them into one conversation.
