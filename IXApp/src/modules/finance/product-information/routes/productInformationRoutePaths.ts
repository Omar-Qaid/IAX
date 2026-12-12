export const PRODUCT_INFORMATION_ROUTE_PATHS = {
  ROOT: '/product-information',
  PRODUCTS: '/product-information/products',
  PRODUCT_DETAILS: '/product-information/products/:productId',
  distinctProductDetails: (productId: string | number) =>
    `/product-information/products/${encodeURIComponent(String(productId))}`,
  RELEASED_PRODUCTS: '/product-information/released-products',
  RELEASED_PRODUCT_DETAILS: '/product-information/released-products/:productId',
  releasedProductDetails: (productId: string | number) =>
    `/product-information/released-products/${encodeURIComponent(String(productId))}`,
  PRODUCT_RELEASE: '/product-information/product-release',
  STORAGE_DIMENSION_GROUPS: '/product-information/storage-dimension-groups',
  TRACKING_DIMENSION_GROUPS: '/product-information/tracking-dimension-groups',
} as const;
