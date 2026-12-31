import { router, useLocalSearchParams } from 'expo-router';
import { ProductView } from '../../components/verdict/ProductView';

export default function ProductScreen() {
  // `name`, `brand`, `image`: preview from the list (see `productHref`).
  const { code, name, brand, image } = useLocalSearchParams<{ code: string; name?: string; brand?: string; image?: string }>();
  // The route can be opened by an outside link: only load photos from Open Food Facts.
  const preview = image?.startsWith('https://images.openfoodfacts.org/') ? image : undefined;
  return (
    <ProductView
      code={code} name={name} brand={brand} preview={preview}
      onScanLabel={() => router.push({ pathname: '/scanner', params: { mode: 'label' } })}
    />
  );
}
