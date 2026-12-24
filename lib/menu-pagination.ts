export type MenuCategory<Dish> = {
  id: number;
  name: string;
  slug: string;
  description: string;
  dishes: Dish[];
};

function pageBounds(total: number, requestedPage: number, pageSize: number) {
  const pageCount = Math.ceil(total / pageSize);
  const page = Math.max(0, Math.min(requestedPage, pageCount - 1));
  const start = page * pageSize;
  return { page, pageCount, start, end: start + pageSize };
}

export function paginateList<Item>(items: Item[], requestedPage: number, pageSize = 8) {
  const total = items.length;
  const { page, pageCount, start, end } = pageBounds(total, requestedPage, pageSize);
  return { visible: items.slice(start, end), total, page, pageCount };
}

export function paginateMenu<Dish>(categories: MenuCategory<Dish>[], requestedPage: number, pageSize = 8) {
  const total = categories.reduce((count, category) => count + category.dishes.length, 0);
  const { page, pageCount, start, end } = pageBounds(total, requestedPage, pageSize);
  let offset = 0;
  const visible = categories.flatMap((category) => {
    const categoryStart = offset;
    offset += category.dishes.length;
    const dishes = category.dishes.slice(Math.max(0, start - categoryStart), Math.max(0, end - categoryStart));
    return dishes.length ? [{ ...category, dishes, totalDishes: category.dishes.length }] : [];
  });

  return { visible, total, page, pageCount };
}

export function categoryPage<Dish>(categories: MenuCategory<Dish>[], slug: string, pageSize = 8) {
  let offset = 0;
  for (const category of categories) {
    if (category.slug === slug && category.dishes.length > 0) return Math.floor(offset / pageSize);
    offset += category.dishes.length;
  }
  return null;
}

export function paginationItems(page: number, pageCount: number): (number | "ellipsis")[] {
  if (pageCount <= 0) return [];
  const pages = [...new Set([0, pageCount - 1, page - 1, page, page + 1])]
    .filter((number) => number >= 0 && number < pageCount)
    .sort((a, b) => a - b);
  const items: (number | "ellipsis")[] = [];
  for (const [index, number] of pages.entries()) {
    if (index > 0) {
      const gap = number - pages[index - 1];
      if (gap === 2) items.push(number - 1);
      if (gap > 2) items.push("ellipsis");
    }
    items.push(number);
  }
  return items;
}
