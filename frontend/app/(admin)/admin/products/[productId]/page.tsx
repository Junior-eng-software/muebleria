import { ProductEditorPage } from "../../../../../components/admin/products/product-editor-page";

export default function EditProductPage({
  params,
}: {
  params: { productId: string };
}) {
  return <ProductEditorPage productId={params.productId} />;
}
