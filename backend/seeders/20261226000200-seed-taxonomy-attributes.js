"use strict";

const path = require("path");
const fs = require("fs");
const { newId } = require("../src/utils/crypto");

// Electronics-specific configurable specification attributes (zero fake product values!)
const ELECTRONICS_ATTRIBUTES = [
  { name: "RAM", slug: "ram", dataType: "text", isVariantAxis: true },
  { name: "Storage", slug: "storage", dataType: "text", isVariantAxis: true },
  { name: "Colour", slug: "colour", dataType: "text", isVariantAxis: true },
  { name: "Processor", slug: "processor", dataType: "text", isVariantAxis: false },
  { name: "Processor Brand", slug: "processor-brand", dataType: "text", isVariantAxis: false },
  { name: "Generation", slug: "generation", dataType: "text", isVariantAxis: false },
  { name: "Display", slug: "display", dataType: "text", isVariantAxis: false },
  { name: "Screen Size", slug: "screen-size", dataType: "text", isVariantAxis: true },
  { name: "Resolution", slug: "resolution", dataType: "text", isVariantAxis: false },
  { name: "Operating System", slug: "operating-system", dataType: "text", isVariantAxis: false },
  { name: "Graphics Card", slug: "graphics-card", dataType: "text", isVariantAxis: false },
  { name: "Capacity", slug: "capacity", dataType: "text", isVariantAxis: true },
  { name: "Energy Rating", slug: "energy-rating", dataType: "text", isVariantAxis: false },
  { name: "CPU Socket", slug: "cpu-socket", dataType: "text", isVariantAxis: false },
  { name: "Chipset", slug: "chipset", dataType: "text", isVariantAxis: false },
  { name: "RAM Generation", slug: "ram-generation", dataType: "text", isVariantAxis: false },
  { name: "Form Factor", slug: "form-factor", dataType: "text", isVariantAxis: false },
  { name: "Power Requirements", slug: "power-requirements", dataType: "text", isVariantAxis: false },
];

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Read approved 9 categories + 50 subcategories directly from storefront data/categories.js (zero duplication)
function loadTaxonomyFromFrontend() {
  const catFile = path.resolve(__dirname, "../../data/categories.js");
  const txt = fs.readFileSync(catFile, "utf8");
  const match = txt.match(/export const CATEGORIES\s*=\s*(\[[\s\S]*?\n\]);/);
  if (!match) return [];
  // Safe static array evaluation for our own repo file
  // eslint-disable-next-line no-new-func
  return new Function(`return ${match[1]}`)();
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const seq = queryInterface.sequelize;
    const now = new Date();
    const categories = loadTaxonomyFromFrontend();

    // 1. Seed 9 root categories + 50 nested subcategories idempotently (ZERO demo products!)
    for (let i = 0; i < categories.length; i += 1) {
      const cat = categories[i];
      let parentId;
      const [existingRoot] = await seq.query("SELECT id FROM categories WHERE slug = ? LIMIT 1", {
        replacements: [cat.slug],
      });
      if (existingRoot.length > 0) {
        parentId = existingRoot[0].id;
      } else {
        parentId = newId();
        await queryInterface.bulkInsert("categories", [
          {
            id: parentId,
            parent_id: null,
            name: cat.name,
            slug: cat.slug,
            description: cat.tagline || null,
            icon: cat.icon || null,
            image_media_id: null,
            display_order: i + 1,
            is_featured: i < 6,
            is_visible_nav: true,
            status: "active",
            created_at: now,
            updated_at: now,
          },
        ]);
      }

      const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
      for (let j = 0; j < subs.length; j += 1) {
        const sub = subs[j];
        const subSlug = sub.slug || slugify(sub.name);
        const [existingSub] = await seq.query("SELECT id FROM categories WHERE slug = ? LIMIT 1", {
          replacements: [subSlug],
        });
        if (existingSub.length === 0) {
          await queryInterface.bulkInsert("categories", [
            {
              id: newId(),
              parent_id: parentId,
              name: sub.name,
              slug: subSlug,
              description: null,
              icon: null,
              image_media_id: null,
              display_order: j + 1,
              is_featured: false,
              is_visible_nav: true,
              status: "active",
              created_at: now,
              updated_at: now,
            },
          ]);
        }
      }
    }

    // 2. Seed configurable electronics attribute definitions idempotently
    for (const a of ELECTRONICS_ATTRIBUTES) {
      const [existing] = await seq.query("SELECT id FROM product_attributes WHERE slug = ? LIMIT 1", {
        replacements: [a.slug],
      });
      if (existing.length === 0) {
        await queryInterface.bulkInsert("product_attributes", [
          {
            id: newId(),
            name: a.name,
            slug: a.slug,
            data_type: a.dataType,
            unit: null,
            is_filterable: true,
            is_variant_axis: a.isVariantAxis,
            status: "active",
            created_at: now,
            updated_at: now,
          },
        ]);
      }
    }

    // 3. Seed draft homepage CMS shell (no unapproved legal copy or fake promos)
    const [homeExists] = await seq.query("SELECT id FROM cms_pages WHERE slug = 'home' LIMIT 1");
    if (homeExists.length === 0) {
      await queryInterface.bulkInsert("cms_pages", [
        {
          id: newId(),
          slug: "home",
          title: "Homepage",
          page_type: "homepage",
          content_json: JSON.stringify({ tagline: "Everything Tech. Anything Possible." }),
          seo_title: "NEHA ENTERPRISES — Everything Tech. Anything Possible.",
          seo_description: null,
          is_approved: false,
          status: "draft",
          created_at: now,
          updated_at: now,
        },
      ]);
    }
  },

  async down() {
    return Promise.resolve();
  },
};
