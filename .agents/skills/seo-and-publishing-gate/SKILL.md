---
name: seo-and-publishing-gate
description: Pre-publish SEO, metadata, accessibility, privacy, and Two-Lane Fan Content compliance check for blog posts, deck guides, and landing pages.
---

# SEO & Publishing Gate

Before marking any content Draft ready to maindeck:

1. Standalone semantic `<h1>` and descriptive `<title>` / meta description (zero baked-in text inside hero art).
2. Exact image framing: aspect-[4/3] on /blog, object-[50%_20%] on Scryfall art_crop, aspect-[63/88] object-contain on full Magic cards.
3. Zero owner names, friend names, emails, or exact owned-card inventory totals in public HTML, JSON, or Open Graph tags.
4. Scryfall artist credits + WotC Fan Content Policy notice intact.
5. Every third-party referral link rendered via `<ReferralChip />` with rel="sponsored noopener" and visible "Referral link" label.
