# Portale Italia — AdSense readiness audit (15 December 2026)

This document records the implementation decisions and the items that must be verified before submitting the site to Google AdSense. It is an internal checklist, not a declaration that Google has approved the site.

## Editorial quality

- [x] 8 practical guides are listed in the editorial library.
- [x] Every guide has a relevant institutional or authoritative reference section.
- [x] Every guide has a topic-specific practical example and a three-point checklist.
- [x] Guide pages identify Portale Italia as publisher; the Chi siamo page identifies Samuel Zezza as project manager without claiming professional qualifications.
- [x] Guide bylines and Fonti e metodo disclose that the texts were drafted with AI assistance; no human expert review is claimed.
- [x] The Sources and Method page distinguishes official statistics, retailer promotions, observed prices and estimates.
- [x] Duplicate methodology copy was removed from the Sources and Method page.
- [ ] Complete an independent human review of all 8 guides for accuracy, originality, readability, spelling, scope and current source links. AI-assisted drafting and automated source checks are not a substitute for this review.
- [x] Automated source checks corrected the PNGLA callback deadlines and no-retroactive-reimbursement caveat, plus TIQV 2026 quarterly-billing and double-billing scope. Human confirmation remains required.
- [ ] Add publication/review dates only after the actual editorial review has happened.
- [ ] Review any user-generated content and external links before it can appear on pages where ads may be shown.

## Identity and legal information

- [x] The project and editorial pages identify Samuel Zezza as the creator/manager.
- [x] The Privacy page names Samuel Zezza as the data controller.
- [x] The Terms page identifies Samuel Zezza as the project manager.
- [x] Publish smlquiz@virgilio.it on Chi siamo, Privacy, Terms and the main footer; it is disclosed as a shared mailbox, not a prezzospesa.it domain address.
- [ ] Verify the mailbox is monitored and determine whether further postal/business identification details are legally required. Never invent these.
- [x] Privacy now describes the known app data flows, external providers, local storage, push endpoints, rights and code-configured retention periods.
- [ ] Verify each legal basis, controller/processor role, DPAs, sub-processors, data-region, international transfer safeguards and provider log retention against live account settings and contracts.
- [ ] Verify that the Supabase daily retention job is actually active in production; the cleanup schedule is present in a repository migration but database state was not inspected.
- [ ] Have the final privacy notice and terms checked against the real service, its providers and applicable Italian/EU law.

## Advertising and consent

- [x] Review of the current public app code found no AdSense ad tags or third-party analytics tags. No ads are currently integrated.
- [ ] Do not add ads to login, account, private finance, private household, private-message or other non-content screens.
- [ ] If ads are introduced, start with clearly labelled placements within public editorial pages only; keep ads separate from navigation, buttons and interactive controls.
- [ ] Do not use overlays, pop-ups, forced redirects, accidental-click layouts or ad placements that imitate navigation.
- [ ] Before serving personalized ads to users in the EEA, UK or Switzerland, configure a Google-certified CMP integrated with IAB TCF. Verify that the CMP is currently listed and supports the applicable TCF version. Review consent requirements for any other ad mode too.
- [ ] Ensure the consent interface offers clear choices and that ad tags respect the resulting consent signals. Do not load advertising tags before the consent implementation is ready.
- [ ] Once an AdSense publisher account and publisher ID exist, add the exact publisher record to the root ads.txt file and verify it is reachable at /ads.txt. Do not create a placeholder publisher ID.

## Search and technical checks

- [x] Sitemap includes the home page, editorial index, all 8 guide URLs, Privacy and Terms.
- [x] Robots rules exclude administrative and ticket routes from crawling.
- [x] Set canonical URLs for the home page, static information pages and guide articles in application metadata.
- [ ] Confirm the canonical host, HTTPS redirects, sitemap and robots.txt on the live production domain; the live domain could not be independently fetched in this audit.
- [ ] Confirm all public pages return the expected HTTP status and have unique titles/descriptions.
- [ ] Test mobile layout, accessibility, navigation, Core Web Vitals and broken links.
- [ ] Confirm GitHub Actions typecheck, tests, production build and Cloudflare Worker build are green for the latest audit commit (latest run pending at time of this update).
- [ ] Verify the production Cloudflare deployment separately; the repository contains a manual fallback workflow and comments describing a Cloudflare Workers Builds integration, but no deployment was confirmed in this audit.
- [ ] Check Search Console for indexing, manual actions, security issues and sitemap processing.

## Google policy references

- [AdSense Program policies](https://support.google.com/adsense/answer/48182)
- [Google Publisher Policies and Restrictions](https://support.google.com/adsense/answer/10008391)
- [Privacy disclosures for publishers](https://support.google.com/adsense/answer/10502938)
- [Google CMP requirements for publishers in the EEA, UK and Switzerland](https://support.google.com/adsense/answer/13554116)
- [Publisher integration with IAB Europe TCF](https://support.google.com/adsense/answer/9804260)

## Audit findings (15 December 2026)\n\n- The current editorial catalogue contains 8 guides (about 8,200 words in total), each with sources, an example and a checklist. Word count is not an AdSense quality threshold.\n- The current public sitemap is generated from 6 static routes and the 8 guide routes.\n- `public/ads.txt` is absent. This is intentional until a real AdSense publisher ID is available; never publish a placeholder.\n- The public site could not be independently checked for live HTTP status, rendered cookie inventory, mobile behavior or deployed version. Repository state is not proof of production state.\n- The privacy notice is more complete but still explicitly requires verification of legal bases, provider contracts, data residency and international transfers.\n\n## Submission gate

Do not submit the site until every unchecked item above that applies to the live service has been resolved and verified. Passing automated builds is necessary, but it does not guarantee AdSense approval.
