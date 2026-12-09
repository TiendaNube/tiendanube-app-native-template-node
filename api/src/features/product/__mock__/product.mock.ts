import { randomInt, randomUUID } from "node:crypto";
import { IProductRequest } from "@features/product";

const adjectives = ["Handcrafted", "Rustic", "Sleek", "Ergonomic", "Elegant", "Modern", "Practical", "Refined"];
const materials = ["Wooden", "Cotton", "Steel", "Leather", "Granite", "Bamboo", "Ceramic", "Linen"];
const items = ["Chair", "Table", "Shirt", "Lamp", "Backpack", "Mug", "Wallet", "Watch"];

const pick = (list: string[]): string => list[randomInt(list.length)];

const productName = (): string => `${pick(adjectives)} ${pick(materials)} ${pick(items)}`;

export const generateProductMock = (): IProductRequest => {
  return {
    images: [
      {
        src: `https://picsum.photos/seed/${randomUUID()}/72/72`,
      },
    ],
    name: {
      en: productName(),
      pt: productName(),
      es: productName(),
    },
  };
};
