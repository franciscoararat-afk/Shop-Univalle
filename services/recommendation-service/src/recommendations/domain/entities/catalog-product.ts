export interface CatalogProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description?: string;
  imageUrl?: string;
  profileId?: string | null;
  active?: boolean;
}
