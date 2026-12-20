---
name: contentful-field-change
description: How to add or change a field of a Contentful copy type (definition in lib/content/, content type in the space, entry). Use when changing site or Territórios copy fields, provisioning Contentful, or when new copy committed to the code does not show on the page.
---

# Changing a Contentful copy field

Changing a field means changing three things together: the definition in `lib/content/`, the content type in the space (`npm run contentful:provision -- --apply` with `CONTENTFUL_MANAGEMENT_TOKEN`; it never overwrites an existing entry) and, when the copy itself changes, the entry. The entry wins over the code, so new copy committed to `lib/content/` does not reach the page until the entry is updated too. `tests/lib/contentfulSpace.test.ts` runs every copy query against the configured space and fails on a missing type or field. Published edits reach the pages within the hour (`REVALIDATE_SECONDS` in `lib/contentful.ts`).
