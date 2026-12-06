import type {
  ProductSuggestion,
  SearchSuggestion,
} from '../../domain/entities/product-suggestion.js';
import type { CatalogReader } from '../../domain/ports/catalog.reader.js';

const MAX_SUGGESTIONS = 8;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .trim();
}

function matchesQuery(product: ProductSuggestion, tokens: string[]): boolean {
  const searchable = normalizeText(
    `${product.name} ${product.category} ${product.description}`,
  );
  return tokens.every((token) => searchable.includes(token));
}

export class GetSuggestionsUseCase {
  constructor(private readonly catalog: CatalogReader) {}

  async execute(query: string, profileId?: string): Promise<SearchSuggestion[]> {
    const tokens = normalizeText(query).split(/\s+/).filter(Boolean);
    if (tokens.join('').length < 2) return [];

    const products = await this.catalog.products(profileId);
    return products
      .filter((product) => product.active && matchesQuery(product, tokens))
      .sort((left, right) => {
        const leftName = normalizeText(left.name);
        const rightName = normalizeText(right.name);
        const leftStartsWith = leftName.startsWith(tokens[0]) ? 0 : 1;
        const rightStartsWith = rightName.startsWith(tokens[0]) ? 0 : 1;
        return leftStartsWith - rightStartsWith ||
          left.name.localeCompare(right.name, 'es');
      })
      .slice(0, MAX_SUGGESTIONS)
      .map(({ id, name, category }) => ({ id, name, category }));
  }
}
