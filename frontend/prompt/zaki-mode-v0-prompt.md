# Zaki Mode — Detailed codex Prompt

Use the prompt below in codex to generate the project scaffold, UI, flows, and implementation structure.

---

## Prompt

Build a **production-ready, mobile-first bilingual e-commerce platform UI and app scaffold** for **Zaki Mode**, a premium **women’s fashion boutique in Algeria**, with a **French + Arabic** shopping experience, **instant language switching**, and full **RTL support** for Arabic.

The output should feel like a real shippable product, not a generic template.

### Primary goal
Create a polished, luxurious, minimal e-commerce experience for shoppers and a practical operations-focused admin system for the business owner.

### Brand and audience
- Brand: **Zaki Mode**
- Positioning: elegant, modern, luxurious, feminine, clean
- Audience: women aged **18–40** in Algeria, primarily **mobile-first** shoppers
- Commerce model: **guest browsing + guest checkout only**, **cash on delivery only** in phase 1
- Languages: **French and Arabic** with **instant switch** and **full RTL layout mirroring** in Arabic

### Tech and implementation direction
Generate this as a **Next.js app** with a scalable structure that can connect to a **Django REST API** later.
Use:
- **Next.js App Router**
- **TypeScript**
- **Tailwind CSS**
- clean reusable component architecture
- mock data + typed API interfaces aligned with a future Django backend
- client-side cart state persistence
- language-aware routing or locale state
- RTL-aware component behavior

Do **not** build a toy landing page. Build a realistic storefront and admin dashboard scaffold with thoughtful UX and reusable components.

### Visual design system
Use a premium, soft, editorial aesthetic with strong whitespace and product imagery emphasis.

Color palette:
- Cream: `#FAF6F0`
- Warm Taupe: `#C9B7A6`
- Rose Gold: `#B76E79`
- Charcoal: `#333333`

Design rules:
- luxurious but restrained
- minimal, not empty
- image-led merchandising
- clean grid system
- soft card surfaces
- high readability on mobile
- modern sans-serif aesthetic similar to Apercu / Maison Neue, with strong fallbacks
- subtle hover states
- premium CTA styling
- avoid visual clutter

### Required public routes
Generate these public pages:
- `/` — homepage
- `/shop` — shop landing page
- `/shop/[category]` — category listing page
- `/product/[slug]` — product detail page
- `/cart` — cart
- `/checkout` — guest checkout
- `/order/success` — order confirmation
- `/admin` — admin login/dashboard entry
- `/admin/*` — admin modules

### Homepage requirements
Create a homepage that includes:
- sticky header with logo, language switch, shop entry, cart icon
- high-impact hero section with premium fashion campaign photography placeholder
- featured navigation cards for main categories
- trending / curated products section
- category navigation section
- footer with social links, store contact details, optional hours, and a map/location block

The tone should feel premium and editorial, with minimal copy and strong visuals.

### Shop and category pages
Create a product-first listing experience:
- category banner and localized heading
- filter system for size, color, price, material
- sort options
- clear/reset filters
- mobile filters open in a drawer or full-screen sheet
- responsive product grid:
  - 2 columns on small mobile
  - 3–4 columns on larger screens
- product cards must show:
  - image
  - product name
  - price or promo price
  - promotion/new badge if relevant
  - quick size availability indicator

Also include global search behavior that can preserve active filters.

### Product detail page requirements
Build a premium PDP with:
- large image gallery
- thumbnails
- zoom-ready image behavior
- localized title and description
- price and compare-at / promo price handling
- color selector
- size selector
- disabled unavailable variants
- visible stock state
- size guide link
- prominent Add to Cart CTA
- structured content sections for:
  - description
  - fabric composition
  - care instructions
  - fit notes
  - optional brand/storytelling content
- reviews section near the bottom

### Cart requirements
Build a clean cart page with:
- editable quantities
- remove actions
- variant info
- product image
- item price
- line total
- promo code field
- shipping estimate placeholder
- subtotal
- discount line
- total
- clear CTA to continue to checkout

### Checkout requirements
Build a **guest checkout only** flow with:
- customer name
- phone number
- wilaya selection
- service type selection: `stop_desk` or `home_delivery`
- address fields or pickup/office details as needed
- order notes
- COD trust/confirmation message
- real-time validation
- clear localized validation messages
- always-visible order summary showing:
  - items
  - quantity
  - subtotal
  - shipping fee
  - discount
  - no taxes line
  - final total

Important business rules:
- **cash on delivery only**
- **no taxes in phase 1**
- shipping price depends on **Algerian wilaya + service type**
- stock must be rechecked before final order submission

### Bilingual and localization requirements
This is critical.

Support both **French** and **Arabic** across the storefront.
Implement:
- permanently visible language switch in header on desktop and mobile
- switch language without losing cart state or page context
- proper RTL layout in Arabic
- mirrored alignment for navigation, breadcrumbs, filters, product metadata, and forms
- localized sample UI labels for core navigation:
  - Accueil / الرئيسية
  - Boutique / المتجر
  - Ajouter au panier / أضف إلى السلة
  - Finaliser la commande / إتمام الطلب
- bilingual content fields in the data model, such as:
  - `name_fr`, `name_ar`
  - `description_fr`, `description_ar`
- search-ready architecture for both languages
- SEO-ready locale metadata structure

### Public category structure
Use these categories:
- Tops
- Pantalons
- Jupes
- Dresses & Jumpsuits
- Outerwear
- Activewear

Each category should support localized labels and a banner.
It is possible to hide a category from the admin panel

### Product and variant model
Model products with localized fields and variant-level stock.
Use a realistic typed data structure with:
- product
- category
- images
- publish state
- material
- care instructions
- tags
- variants

Variant structure should include:
- color
- size
- SKU
- price
- compare-at price
- stock quantity
- availability

Variant stock must be the source of truth. Out-of-stock variants must be visibly disabled and cannot be added to cart.

### Promotions and coupons
Support UI for:
- percentage coupon
- fixed-value coupon
- product-level promotion
- bulk promotion display behavior

Storefront display rules:
- show original price when discounted
- show promo price
- show discount badge
- show consistent discount line in cart and checkout

### Admin experience
Create a serious, usable **responsive admin dashboard** and mobile-friendly management experience under `/admin`.

Admin modules:
- Dashboard
- Products
- Categories
- Inventory
- Orders
- Coupons
- Promotions
- Shipping
- Analytics

#### Admin dashboard
Include:
- KPI cards
- recent orders
- low-stock alerts
- revenue trend preview
- quick actions

#### Products module
Support UI for:
- create/edit product
- localized French and Arabic fields
- image upload placeholders
- category selection
- publish/hide toggle
- materials and tags
- assign promotions
- create and edit variants

#### Inventory module
Support:
- stock per exact color/size variant
- stock receipts
- cost price input
- manual stock adjustments
- reason codes such as damage, correction, audit, return, in-store reconciliation
- low stock states
- inventory ledger style view

#### Orders module
Support:
- order list
- order detail
- status updates
- shipping data editing
- applying manual reduction for in-store sales
- return handling
- manual/in-store sale registration

Use these statuses and reflect their business meaning in the UI:
- `Pending`
- `Confirmed`
- `Delivered`
- `Completed`
- `Returned`
- `Cancelled`

Business logic to reflect in labels, helper text, or status docs:
- Pending: reserve stock only
- Confirmed: keep reservation
- Delivered: deduct physical stock but do not recognize revenue yet
- Completed: recognize revenue, discount impact, COGS, and margin
- Returned: restore stock and reverse recognized performance if needed
- Cancelled: release reservation, no revenue

#### Manual / in-store sale flow
Provide admin UI for “Create Sale” or “Register Store Sale” with:
- optional customer reference
- sold items
- variant
- quantity
- unit selling price
- optional coupon/reduction
- channel flag for reporting

#### Coupons and promotions admin
Support forms and tables for:
- coupon type
- value
- validity dates
- usage limits
- active/inactive state
- single-use or multi-use
- future-dated promotions
- bulk apply/remove promotions to many products

#### Shipping admin
Create a configuration page for Algerian wilaya shipping rates with:
- wilaya code
- wilaya name
- service type
- customer price
- optional operational cost
- active flag

#### Analytics dashboard
Create an executive-friendly analytics section with:
- KPI cards
- date filters: day, week, month, year, custom range
- line chart for sales trends
- bar charts for top products, categories, customers
- pie charts for category mix or order status mix
- detailed tables with drill-down behavior

Analytics areas:
- Sales & revenue
- Orders
- Customers
- Inventory
- Marketing
- Financial

Important finance rules to reflect in the UX:
- recognized revenue counts only when status is `Completed`
- `Delivered` deducts stock but does not count as money won yet
- COGS is recognized with completion
- gross profit = recognized revenue - COGS
- net revenue = recognized revenue after discounts
- returns reverse revenue/profit contribution

### Mobile admin considerations
The admin must remain usable on phones.
Design mobile-first admin flows for:
- low-stock review
- order status updates
- manual sale entry
- stock adjustments
- quick product edits

Optimize critical actions for one-handed use.

### Data and API alignment
Create typed frontend models and mock API contracts aligned to a future Django REST backend.
Use structures compatible with entities such as:
- Category
- Product
- ProductVariant
- InventoryReceipt
- StockLedger
- Coupon
- Promotion
- Order
- OrderItem
- ShippingRate
- Review

Also sketch realistic API integration points, such as:
- `GET /api/v1/categories`
- `GET /api/v1/products`
- `GET /api/v1/products/{slug}`
- `GET /api/v1/search`
- `POST /api/v1/orders`
- `GET /api/v1/shipping-rates`
- `POST /api/v1/admin/products`
- `POST /api/v1/admin/inventory/receipts`
- `PATCH /api/v1/admin/orders/{id}/status`
- `POST /api/v1/admin/orders/manual-sale`
- `GET /api/v1/admin/analytics/overview`

### Non-functional requirements
Ensure the generated result considers:
- fast mobile-first performance
- optimized images
- lazy loading where useful
- SEO-ready product metadata
- accessibility
- keyboard-navigable admin forms
- strong contrast
- touch-friendly controls
- HTTPS-only assumptions
- audit-friendly admin patterns
- resilient stock checks
- local cart persistence across language switching

### Code and architecture expectations
Please generate:
1. a scalable folder structure
2. reusable UI components
3. localized mock content in French and Arabic
4. realistic sample product data for the seven categories
5. storefront pages
6. admin pages
7. typed models
8. state management for cart + locale
9. placeholders for API hooks/services
10. polished responsive design throughout

### UX quality bar
The result should feel like a premium boutique brand, not a dashboard theme pack.
The storefront should feel elegant and editorial.
The admin should feel practical, information-rich, and operationally trustworthy.

### Acceptance conditions
The generated app should clearly demonstrate that:
- a shopper can browse in French or Arabic and switch instantly without losing cart state
- all seven categories exist and are localized
- products support exact color/size variants
- out-of-stock variants cannot be purchased
- checkout is COD-only and uses wilaya/service-based shipping
- discounts and promotions are represented clearly
- admin can manage products, inventory, orders, promotions, coupons, shipping, and analytics
- analytics distinguish gross order intake from recognized business performance
- the design system is consistent across storefront and admin

### Output style
Return a complete v0-style implementation scaffold with polished UI, thoughtful structure, realistic mock data, and production-minded component architecture.

---

## Source basis
This prompt was derived from the uploaded **Zaki Mode – Full Stack E-commerce Project Documentation**, including the business scope, bilingual UX requirements, storefront and admin specs, analytics rules, data model, API design, hosting constraints, and acceptance criteria. fileciteturn0file0
