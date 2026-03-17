# 06 -- WooCommerce Integration

Syncs product and order data from the artribute.org WordPress/WooCommerce shop into the Member Hub.

## Architecture

```
artribute.org (WooCommerce REST API)
  └── /wp-json/wc/v3/products
  └── /wp-json/wc/v3/orders
          │
          ▼  (polled every 30 min by @Scheduled)
  Spring Boot — WooCommerceService
          │
          ▼  (upsert by woo_product_id / woo_order_id)
  PostgreSQL — artworks / artwork_orders tables
          │
          ▼  (REST API)
  ArtworkController → /api/v1/artworks/**
          │
          ▼  (React Query hooks)
  Next.js — Artworks page
```

---

## Backend Configuration

New properties in `application.yml`:

```yaml
artribute:
  woocommerce:
    base-url: https://artribute.org/wp-json/wc/v3
    consumer-key: ${WOO_CONSUMER_KEY}
    consumer-secret: ${WOO_CONSUMER_SECRET}
    sync-interval-minutes: 30
```

`WOO_CONSUMER_KEY` and `WOO_CONSUMER_SECRET` are generated in the WooCommerce admin under Settings → Advanced → REST API.

---

## New Database Entities

### `artworks` table (Flyway V6)

| Column         | Type                     | Constraints                |
|----------------|--------------------------|----------------------------|
| `id`           | `UUID`                   | PK, default `gen_random_uuid()` |
| `woo_product_id` | `BIGINT`               | UNIQUE NOT NULL            |
| `title`        | `VARCHAR(500)`           | NOT NULL                   |
| `description`  | `TEXT`                   |                            |
| `price`        | `NUMERIC(12,2)`          |                            |
| `currency`     | `VARCHAR(3)`             | default `'GBP'`           |
| `image_url`    | `TEXT`                   |                            |
| `permalink`    | `TEXT`                   |                            |
| `artist_id`    | `UUID`                   | FK → `users(id)`, nullable |
| `status`       | `VARCHAR(50)`            | NOT NULL, default `'ACTIVE'` |
| `synced_at`    | `TIMESTAMPTZ`            | NOT NULL                   |
| `created_at`   | `TIMESTAMPTZ`            | NOT NULL                   |
| `updated_at`   | `TIMESTAMPTZ`            | NOT NULL                   |

### `artwork_orders` table (Flyway V6)

| Column         | Type                     | Constraints                |
|----------------|--------------------------|----------------------------|
| `id`           | `UUID`                   | PK, default `gen_random_uuid()` |
| `woo_order_id` | `BIGINT`                 | UNIQUE NOT NULL            |
| `artwork_id`   | `UUID`                   | FK → `artworks(id)`, nullable |
| `buyer_email`  | `VARCHAR(255)`           |                            |
| `buyer_name`   | `VARCHAR(255)`           |                            |
| `amount`       | `NUMERIC(12,2)`          | NOT NULL                   |
| `currency`     | `VARCHAR(3)`             | default `'GBP'`           |
| `status`       | `VARCHAR(50)`            | NOT NULL                   |
| `order_date`   | `TIMESTAMPTZ`            |                            |
| `synced_at`    | `TIMESTAMPTZ`            | NOT NULL                   |
| `created_at`   | `TIMESTAMPTZ`            | NOT NULL                   |
| `updated_at`   | `TIMESTAMPTZ`            | NOT NULL                   |

---

## JPA Entities

### `Artwork`

```java
@Entity @Table(name = "artworks")
public class Artwork {
    @Id @GeneratedValue(strategy = GenerationType.UUID) UUID id;
    Long wooProductId;          // unique
    String title;
    String description;
    BigDecimal price;
    String currency;            // "GBP"
    String imageUrl;
    String permalink;
    @ManyToOne(fetch = LAZY) @JoinColumn(name = "artist_id") User artist;  // nullable
    String status;              // "ACTIVE", "DRAFT", "ARCHIVED"
    Instant syncedAt;
    Instant createdAt;
    Instant updatedAt;
}
```

### `ArtworkOrder`

```java
@Entity @Table(name = "artwork_orders")
public class ArtworkOrder {
    @Id @GeneratedValue(strategy = GenerationType.UUID) UUID id;
    Long wooOrderId;            // unique
    @ManyToOne(fetch = LAZY) @JoinColumn(name = "artwork_id") Artwork artwork;  // nullable
    String buyerEmail;
    String buyerName;
    BigDecimal amount;
    String currency;
    String status;              // "COMPLETED", "PROCESSING", "REFUNDED"
    Instant orderDate;
    Instant syncedAt;
    Instant createdAt;
    Instant updatedAt;
}
```

---

## WooCommerce Sync Service

`WooCommerceService` is `@Service` with `@Scheduled` polling.

### Authentication

WooCommerce REST API uses query-parameter authentication:
```
GET /wp-json/wc/v3/products?consumer_key=ck_...&consumer_secret=cs_...
```

### `syncProducts()`

1. `GET /products?per_page=100&page=N` (paginate until empty)
2. For each product, upsert `Artwork` by `wooProductId`
3. Map: `product.name` → `title`, `product.description` → `description`, `product.price` → `price`, `product.images[0].src` → `imageUrl`, `product.permalink` → `permalink`, `product.status` → `status`

### `syncOrders()`

1. `GET /orders?per_page=100&page=N` (paginate until empty)
2. For each order + line item, upsert `ArtworkOrder` by `wooOrderId`
3. Map: `order.billing.email` → `buyerEmail`, `order.billing.first_name + last_name` → `buyerName`, `order.total` → `amount`, `order.currency` → `currency`, `order.status` → `status`, `order.date_created` → `orderDate`
4. Link to `Artwork` via matching `wooProductId` from `line_items[].product_id`

### Schedule

```java
@Scheduled(fixedRateString = "${artribute.woocommerce.sync-interval-minutes:30}",
           timeUnit = java.util.concurrent.TimeUnit.MINUTES)
public void scheduledSync() { syncProducts(); syncOrders(); }
```

---

## New API Endpoints

### OpenAPI Additions

```yaml
/api/v1/artworks:
  get:
    tags: [artworks]
    operationId: listArtworks
    summary: List synced artworks
    responses:
      '200':
        content:
          application/json:
            schema:
              type: array
              items:
                $ref: '#/components/schemas/ArtworkResponse'

/api/v1/artworks/{artworkId}:
  get:
    tags: [artworks]
    operationId: getArtwork
    parameters:
      - name: artworkId
        in: path
        required: true
        schema:
          type: string
          format: uuid
    responses:
      '200':
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ArtworkResponse'

/api/v1/artworks/orders:
  get:
    tags: [artworks]
    operationId: listArtworkOrders
    summary: List artwork orders for the current user (matched by email)
    responses:
      '200':
        content:
          application/json:
            schema:
              type: array
              items:
                $ref: '#/components/schemas/ArtworkOrderResponse'
```

### Response Schemas

```yaml
ArtworkResponse:
  type: object
  properties:
    id: { type: string, format: uuid }
    title: { type: string }
    description: { type: string }
    price: { type: number }
    currency: { type: string }
    imageUrl: { type: string }
    permalink: { type: string }
    artistName: { type: string, nullable: true }
    status: { type: string }

ArtworkOrderResponse:
  type: object
  properties:
    id: { type: string, format: uuid }
    artworkTitle: { type: string, nullable: true }
    buyerName: { type: string }
    amount: { type: number }
    currency: { type: string }
    status: { type: string }
    orderDate: { type: string, format: date-time }
```

### Authorization

All artwork endpoints require `isAuthenticated()`. No role restriction — all roles can browse artworks and see their orders.

---

## Frontend

### New Hooks in `use-api.ts`

```typescript
export function useArtworks() {
  return useQuery<FrontendArtwork[]>({
    queryKey: ["artworks"],
    queryFn: () => apiFetch<BackendArtwork[]>("/artworks").then(list => list.map(mapArtwork)),
  });
}

export function useArtworkOrders() {
  return useQuery<FrontendArtworkOrder[]>({
    queryKey: ["artworkOrders"],
    queryFn: () => apiFetch<BackendArtworkOrder[]>("/artworks/orders").then(list => list.map(mapArtworkOrder)),
  });
}
```

### New Page: `src/app/(dashboard)/artworks/page.tsx`

- Grid of artwork cards showing image, title, price, artist name
- Each card has a "View on artribute.org" external link (`permalink`)
- Tab for "My Orders" showing the user's artwork purchases (from `useArtworkOrders`)
- Loading skeletons while data fetches
- Empty state if no artworks synced yet

### Sidebar Nav Update

Add to `dashboardNavItems` in `src/config/dashboard-nav.ts`:

```typescript
{
  title: 'Artworks',
  href: '/artworks',
  icon: Palette,  // from lucide-react
  // no roles restriction — visible to all authenticated users
}
```

### Middleware Update

Add `/artworks` to `PROTECTED_PATHS` in `middleware.ts` and to the `matcher` config.
