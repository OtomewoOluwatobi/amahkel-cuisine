import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryPage, paginateList, paginateMenu, paginationItems } from "../lib/menu-pagination.ts";

const category = (slug, dishes) => ({ id: slug.length, name: slug, slug, description: "", dishes });
const menu = [
  category("rice", Array.from({ length: 10 }, (_, index) => `rice-${index + 1}`)),
  category("soup", Array.from({ length: 7 }, (_, index) => `soup-${index + 1}`)),
];

test("paginates across categories without losing their total counts", () => {
  const first = paginateMenu(menu, 0);
  assert.equal(first.total, 17);
  assert.equal(first.pageCount, 3);
  assert.deepEqual(first.visible.map((c) => [c.slug, c.dishes.length, c.totalDishes]), [["rice", 8, 10]]);

  const second = paginateMenu(menu, 1);
  assert.deepEqual(second.visible.map((c) => [c.slug, c.dishes.length, c.totalDishes]), [["rice", 2, 10], ["soup", 6, 7]]);
  assert.deepEqual(paginateMenu(menu, 2).visible[0].dishes, ["soup-7"]);
});

test("clamps pages after results shrink and handles an empty menu", () => {
  const filtered = [category("soup", ["soup-1"])];
  assert.equal(paginateMenu(filtered, 2).page, 0);
  assert.equal(paginateMenu(menu, -1).page, 0);
  assert.equal(paginateMenu([category("rice", menu[0].dishes.slice(0, 8))], 0).pageCount, 1);
  assert.equal(paginateMenu([category("rice", menu[0].dishes.slice(0, 9))], 0).pageCount, 2);
  assert.deepEqual(paginateMenu([], 0), { visible: [], total: 0, page: 0, pageCount: 0 });
});

test("finds the first page of a category, including across page boundaries", () => {
  assert.equal(categoryPage(menu, "rice"), 0);
  assert.equal(categoryPage(menu, "soup"), 1);
  assert.equal(categoryPage(menu, "missing"), null);
});

test("page size changes the visible dishes and category links", () => {
  const result = paginateMenu(menu, 0, 16);
  assert.equal(result.pageCount, 2);
  assert.deepEqual(result.visible.map((c) => c.dishes.length), [10, 6]);
  assert.equal(paginateMenu(menu, 1, 16).visible[0].dishes[0], "soup-7");
  assert.equal(categoryPage(menu, "soup", 16), 0);
});

test("page links include the current and boundary pages with meaningful gaps", () => {
  assert.deepEqual(paginationItems(0, 0), []);
  assert.deepEqual(paginationItems(0, 4), [0, 1, 2, 3]);
  assert.deepEqual(paginationItems(0, 10), [0, 1, "ellipsis", 9]);
  assert.deepEqual(paginationItems(5, 10), [0, "ellipsis", 4, 5, 6, "ellipsis", 9]);
  assert.deepEqual(paginationItems(9, 10), [0, "ellipsis", 8, 9]);
});

test("paginates filtered tray results and clamps a page that no longer exists", () => {
  const trays = Array.from({ length: 19 }, (_, index) => index + 1);
  assert.deepEqual(paginateList(trays, 1).visible, [9, 10, 11, 12, 13, 14, 15, 16]);
  assert.deepEqual(paginateList(trays, 2).visible, [17, 18, 19]);
  assert.deepEqual(paginateList(trays.slice(0, 3), 2), { visible: [1, 2, 3], total: 3, page: 0, pageCount: 1 });
  assert.equal(paginateList(trays, 0, 16).visible.length, 16);
  assert.deepEqual(paginateList([], 0), { visible: [], total: 0, page: 0, pageCount: 0 });
});
