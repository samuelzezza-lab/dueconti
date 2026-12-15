# Samuel — AdSense readiness checklist

This document records the implementation decisions and the items that must be verified before submitting the site to Google AdSense. It is an internal checklist, not a declaration that Google has approved the site.

## Editorial quality

- [x] 8 practical guides are listed in the editorial library.
- [x] Every guide has a relevant institutional or authoritative reference section.
- [x] Every guide has a topic-specific practical example and a three-point checklist.
- [x] The guide detail page identifies the project owner without claiming professional qualifications.
- [x] The Sources and Method page distinguishes official statistics, retailer promotions, observed prices and estimates.
- [x] Duplicate methodology copy was removed from the Sources and Method page.
- [ ] Complete a human review of all 8 guides for accuracy, originality, readability, spelling and current source links. AI-assisted drafting is not a substitute for editorial verification.
- [ ] Add publication/review dates only after the actual editorial review has happened.
- [ ] Review any user-generated content and external links before it can appear on pages where ads may be shown.

## Identity and legal information

- [x] The project and editorial pages identify Samuel Zezza as the creator/manager.
- [x] The Privacy page names Samuel Zezza as the data controller.
- [x] The Terms page identifies Samuel Zezza as the project manager.
- [x] Publish the owner-provided contact email smlquiz@virgilio.it on Privacy and Terms; it is disclosed as a shared mailbox, not a prezzospesa.it domain address.
- [ ] Verify the mailbox is monitored and determine whether further postal/business identification details are legally required. Never invent these.
- [ ] Complete and verify the legal bases, recipients/processors, retention periods, international transfers, data-subject request procedure and deletion/export process against the actual production configuration.
- [ ] Have the final privacy notice and terms checked against the real service, its providers and applicable Italian/EU law.

## Advertising and consent

- [x] A code search found no AdSense ad tags or Google advertising scripts in the repository at the time of this audit.
- [ ] Do not add ads to login, account, private finance, private household, private-message or other non-content screens.
- [ ] If ads are introduced, start with clearly labelled placements within public editorial pages only; keep ads separate from navigation, buttons and interactive controls.
- [ ] Do not use overlays, pop-ups, forced redirects, accidental-click layouts or ad placements that imitate navigation.
- [ ] Before serving ads to users in the EEA, UK or Switzerland, configure a Google-certified CMP integrated with IAB TCF where required. Verify the CMP is currently certified and supports the applicable TCF version.
- [ ] Ensure the consent interface offers clear choices and that ad tags respect the resulting consent signals. Do not load advertising tags before the consent implementation is ready.
- [ ] Once an AdSense publisher account and publisher ID exist, add the exact publisher record to the root ads.txt file and verify it is reachable at /ads.txt. Do not create a placeholder publisher ID.

## Search and technical checks

- [x] Sitemap includes the home page, editorial index, all 8 guide URLs, Privacy and Terms.
- [x] Robots rules exclude administrative and ticket routes from crawling.
- [ ] Confirm the canonical host, HTTPS redirects, sitemap and robots.txt on the live production domain.
- [ ] Confirm all public pages return the expected HTTP status and have unique titles/descriptions.
- [ ] Test mobile layout, accessibility, navigation, Core Web Vitals and broken links.
- [ ] Confirm GitHub Actions typecheck, tests, production build and Cloudflare Worker build are green for the final commit.
- [ ] Verify the production Cloudflare deployment separately; a successful CI build is not proof of publication.
- [ ] Check Search Console for indexing, manual actions, security issues and sitemap processing.

## Google policy references

- [AdSense Program policies](https://support.google.com/adsense/answer/48182)
- [Google Publisher Policies and Restrictions](https://support.google.com/adsense/answer/10008391)
- [Privacy disclosures for publishers](https://support.google.com/adsense/answer/10502938)
- [Google CMP requirements for publishers in the EEA, UK and Switzerland](https://support.google.com/adsense/answer/13554116)
- [Publisher integration with IAB Europe TCF](https://support.google.com/adsense/answer/9804260)

## Submission gate

Do not submit the site until every unchecked item above that applies to the live service has been resolved and verified. Passing automated builds is necessary, but it does not guarantee AdSense approval.
