export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string | null;
  isAvailable: boolean;
  isPopular: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FoodCategory {
  id: string;
  name: string;
  imageUrl?: string | null;
}