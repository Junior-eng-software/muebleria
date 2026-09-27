const fs = require('fs');
let c = fs.readFileSync('frontend/components/admin/products/product-photos-section.test.tsx', 'utf8');
c = c.replace(/screen\.getByRole\("button",\s*\{\s*name:\s*"Eliminar fotograf.a"\s*\}\)/g, 'screen.getAllByRole("button", { name: "Eliminar fotografía" })[1]');
fs.writeFileSync('frontend/components/admin/products/product-photos-section.test.tsx', c);
