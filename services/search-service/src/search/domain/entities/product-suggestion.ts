export interface ProductSuggestion {
  id: string;
  name: string;
  category: string;
  description: string;
  profileId: string | null;
  active: boolean;
}

export interface SearchSuggestion {
  id: string;
  name: string;
  category: string;
}
