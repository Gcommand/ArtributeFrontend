"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Palette, ExternalLink, ShoppingBag, User, Mail, Instagram, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useArtworks, useArtworkOrders } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";
import type { FrontendArtwork, FrontendArtworkOrder } from "@/hooks/use-api";
import { useState } from "react";

function ArtworkCardSkeleton() {
  return (
    <Card className="flex flex-col shadow-lg">
      <CardHeader className="p-0">
        <Skeleton className="w-full aspect-square rounded-t-lg" />
      </CardHeader>
      <CardContent className="p-4 space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-4 w-1/4" />
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Skeleton className="h-9 w-full" />
      </CardFooter>
    </Card>
  );
}

function OrderRowSkeleton() {
  return (
    <div className="flex items-center justify-between border-b py-4 last:border-0">
      <div className="space-y-1">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-6 w-16" />
    </div>
  );
}

function formatPrice(price: number | null, currency: string) {
  if (price === null) return "Price on request";
  return new Intl.NumberFormat("en-HK", {
    style: "currency",
    currency: currency || "HKD",
  }).format(price);
}

function ImageGallery({ images, title }: { images: FrontendArtwork["images"]; title: string }) {
  const [idx, setIdx] = useState(0);
  if (!images || images.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="relative w-full aspect-[4/3] bg-muted rounded-lg overflow-hidden">
        <Image
          src={images[idx].src}
          alt={images[idx].alt || title}
          fill
          className="object-contain"
          sizes="(max-width: 768px) 100vw, 600px"
        />
        {images.length > 1 && (
          <>
            <button
              onClick={() => setIdx((idx - 1 + images.length) % images.length)}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => setIdx((idx + 1) % images.length)}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className={`w-2 h-2 rounded-full transition-colors ${i === idx ? "bg-white" : "bg-white/40"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`relative w-16 h-16 rounded border-2 overflow-hidden flex-shrink-0 transition-colors ${
                i === idx ? "border-primary" : "border-transparent"
              }`}
            >
              <Image src={img.src} alt={img.alt || ""} fill className="object-cover" sizes="64px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ArtworkDetailDialog({ artwork }: { artwork: FrontendArtwork }) {
  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="text-xl">{artwork.title}</DialogTitle>
      </DialogHeader>

      <ImageGallery images={artwork.images} title={artwork.title} />

      <div className="grid gap-4 mt-4">
        {/* Price */}
        <div className="flex items-baseline gap-2">
          {artwork.onSale && artwork.regularPrice != null ? (
            <>
              <span className="text-2xl font-bold text-primary">
                {formatPrice(artwork.salePrice, artwork.currency)}
              </span>
              <span className="text-lg text-muted-foreground line-through">
                {formatPrice(artwork.regularPrice, artwork.currency)}
              </span>
              <Badge variant="destructive" className="ml-1">Sale</Badge>
            </>
          ) : (
            <span className="text-2xl font-bold text-primary">
              {formatPrice(artwork.price, artwork.currency)}
            </span>
          )}
        </div>

        {/* Stock & Sales */}
        <div className="flex flex-wrap gap-2">
          {artwork.stockQuantity !== null && (
            <Badge variant={artwork.stockQuantity > 0 ? "default" : "secondary"}>
              {artwork.stockQuantity > 0 ? `${artwork.stockQuantity} in stock` : "Sold out"}
            </Badge>
          )}
          {artwork.totalSales != null && artwork.totalSales > 0 && (
            <Badge variant="outline">{artwork.totalSales} sold</Badge>
          )}
        </div>

        {/* Artist Info */}
        {artwork.artistName && (
          <div className="border rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold">{artwork.artistName}</span>
            </div>
            {artwork.artistBio && (
              <p className="text-sm text-muted-foreground line-clamp-4">{artwork.artistBio}</p>
            )}
            <div className="flex flex-wrap gap-3 text-sm">
              {artwork.artistEmail && (
                <a href={`mailto:${artwork.artistEmail}`} className="flex items-center gap-1 text-primary hover:underline">
                  <Mail className="h-3.5 w-3.5" />{artwork.artistEmail}
                </a>
              )}
              {artwork.artistSocialLink && (
                <a href={artwork.artistSocialLink} target="_blank" rel="noopener noreferrer"
                   className="flex items-center gap-1 text-primary hover:underline">
                  <Instagram className="h-3.5 w-3.5" />Social
                </a>
              )}
            </div>
          </div>
        )}

        {/* Artwork Details */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {artwork.medium && (
            <>
              <span className="text-muted-foreground">Medium</span>
              <span>{artwork.medium}</span>
            </>
          )}
          {artwork.yearCreated && (
            <>
              <span className="text-muted-foreground">Year</span>
              <span>{artwork.yearCreated}</span>
            </>
          )}
          {artwork.dimensions && (
            <>
              <span className="text-muted-foreground">Dimensions</span>
              <span>{artwork.dimensions}</span>
            </>
          )}
          {artwork.editionInfo && (
            <>
              <span className="text-muted-foreground">Edition</span>
              <span>{artwork.editionInfo}</span>
            </>
          )}
        </div>

        {/* Description */}
        {artwork.description && (
          <div>
            <h4 className="font-semibold mb-1">Description</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-line">{artwork.description}</p>
          </div>
        )}

        {/* Actions */}
        {artwork.permalink && (
          <Button asChild className="w-full">
            <a href={artwork.permalink} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" />
              View on artribute.org
            </a>
          </Button>
        )}
      </div>
    </DialogContent>
  );
}

function ArtworkCard({ artwork }: { artwork: FrontendArtwork }) {
  return (
    <Dialog>
      <Card className="flex flex-col shadow-lg hover:shadow-xl transition-shadow">
        <DialogTrigger asChild>
          <button className="text-left">
            <CardHeader className="p-0 relative">
              {artwork.imageUrl ? (
                <div className="relative w-full aspect-square">
                  <Image
                    src={artwork.imageUrl}
                    alt={artwork.title}
                    fill
                    className="object-cover rounded-t-lg"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                </div>
              ) : (
                <div className="w-full aspect-square bg-muted rounded-t-lg flex items-center justify-center">
                  <Palette className="h-16 w-16 text-muted-foreground/40" />
                </div>
              )}
              {/* Badges overlay */}
              <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                {artwork.onSale && <Badge variant="destructive">Sale</Badge>}
                {artwork.stockQuantity !== null && artwork.stockQuantity <= 0 && (
                  <Badge variant="secondary">Sold out</Badge>
                )}
                {artwork.wooDateCreated && isRecent(artwork.wooDateCreated) && (
                  <Badge variant="default">New</Badge>
                )}
              </div>
              {artwork.images && artwork.images.length > 1 && (
                <div className="absolute bottom-2 right-2">
                  <Badge variant="outline" className="bg-black/50 text-white border-0 text-xs">
                    {artwork.images.length} photos
                  </Badge>
                </div>
              )}
            </CardHeader>
          </button>
        </DialogTrigger>

        <CardContent className="flex-grow p-4 space-y-1.5">
          <DialogTrigger asChild>
            <button className="text-left w-full">
              <CardTitle className="text-lg line-clamp-2 hover:text-primary transition-colors">
                {artwork.title}
              </CardTitle>
            </button>
          </DialogTrigger>
          {artwork.artistName && (
            <p className="text-sm text-muted-foreground">by {artwork.artistName}</p>
          )}
          {artwork.medium && (
            <p className="text-xs text-muted-foreground">{artwork.medium}</p>
          )}
          <div className="flex items-baseline gap-2 pt-1">
            {artwork.onSale && artwork.regularPrice != null ? (
              <>
                <span className="text-base font-semibold text-primary">
                  {formatPrice(artwork.salePrice, artwork.currency)}
                </span>
                <span className="text-sm text-muted-foreground line-through">
                  {formatPrice(artwork.regularPrice, artwork.currency)}
                </span>
              </>
            ) : (
              <span className="text-base font-semibold text-primary">
                {formatPrice(artwork.price, artwork.currency)}
              </span>
            )}
          </div>
        </CardContent>

        <CardFooter className="p-4 pt-0">
          {artwork.permalink ? (
            <Button asChild variant="outline" className="w-full" size="sm">
              <a href={artwork.permalink} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                View on artribute.org
              </a>
            </Button>
          ) : (
            <Button variant="outline" className="w-full" size="sm" disabled>
              No link available
            </Button>
          )}
        </CardFooter>
      </Card>

      <ArtworkDetailDialog artwork={artwork} />
    </Dialog>
  );
}

function isRecent(dateStr: string): boolean {
  try {
    const date = new Date(dateStr);
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return date.getTime() > thirtyDaysAgo;
  } catch {
    return false;
  }
}

function OrderRow({ order }: { order: FrontendArtworkOrder }) {
  return (
    <div className="flex items-center justify-between border-b py-4 last:border-0">
      <div className="space-y-1">
        <p className="font-medium">{order.artworkTitle}</p>
        <p className="text-sm text-muted-foreground">
          {order.orderDate
            ? new Date(order.orderDate).toLocaleDateString("en-HK", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })
            : "Date unknown"}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-semibold">
          {formatPrice(order.amount, order.currency)}
        </span>
        <Badge variant={order.status === "Completed" ? "default" : "secondary"}>
          {order.status}
        </Badge>
      </div>
    </div>
  );
}

export default function ArtworksPage() {
  const { data: artworks, isLoading: artworksLoading } = useArtworks();
  const { data: orders, isLoading: ordersLoading } = useArtworkOrders();

  const publishedArtworks = artworks?.filter(a => a.status === "ACTIVE");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Palette className="h-8 w-8" />
          Artworks
        </h1>
        <p className="text-muted-foreground mt-1">
          Browse artworks from artribute.org and track your purchases.
        </p>
      </div>

      <Tabs defaultValue="catalog" className="space-y-4">
        <TabsList>
          <TabsTrigger value="catalog">
            Catalog
            {publishedArtworks && (
              <Badge variant="secondary" className="ml-2 text-xs">{publishedArtworks.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="orders">
            <ShoppingBag className="mr-2 h-4 w-4" />
            My Orders
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog">
          {artworksLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ArtworkCardSkeleton key={i} />
              ))}
            </div>
          ) : !publishedArtworks || publishedArtworks.length === 0 ? (
            <Card className="p-12 text-center">
              <Palette className="mx-auto h-12 w-12 text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-semibold">No artworks yet</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Artworks from artribute.org will appear here once synced.
              </p>
              <Button asChild variant="outline" className="mt-4">
                <a href="https://artribute.org/shop/" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Visit artribute.org Shop
                </a>
              </Button>
            </Card>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {publishedArtworks.map((artwork) => (
                <ArtworkCard key={artwork.id} artwork={artwork} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="orders">
          {ordersLoading ? (
            <Card className="p-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <OrderRowSkeleton key={i} />
              ))}
            </Card>
          ) : !orders || orders.length === 0 ? (
            <Card className="p-12 text-center">
              <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-semibold">No orders yet</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Your artwork purchases from artribute.org will appear here.
              </p>
            </Card>
          ) : (
            <Card className="p-6">
              {orders.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
