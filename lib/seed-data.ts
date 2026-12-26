/**
 * Menu seeded from the Amahkel Cuisine price lists.
 * `single` = single-portion price (first price list).
 * `trays`  = [2L, 3L, 4L] tray prices (second price list).
 * Prices are in pounds here and stored as pence.
 */
type SeedDish = {
  name: string;
  description: string;
  single?: number;
  trays?: number[];
  featured?: boolean;
};

export const SEED_MENU: { name: string; slug: string; description: string; dishes: SeedDish[] }[] = [
  {
    name: "Rice Dishes",
    slug: "rice-dishes",
    description: "Party-style rice and pasta, cooked fresh to order.",
    dishes: [
      { name: "Jollof Rice", description: "Smoky Nigerian party jollof cooked in a rich tomato and pepper base.", single: 17, trays: [35, 60, 70, 85, 145], featured: true },
      { name: "Fried Rice", description: "Nigerian-style fried rice with mixed vegetables, liver and prawns.", single: 17, trays: [35, 60, 95, 165, 365], featured: true },
      { name: "Native Rice", description: "Palm-oil rice cooked with smoked fish, crayfish and ugu leaves.", single: 20, trays: [45, 60, 95, 145, 280] },
      { name: "Coconut Jollof", description: "Jollof rice cooked in creamy coconut milk.", single: 20, trays: [45, 65, 75, 100, 280] },
      { name: "Coconut Rice", description: "Fragrant rice simmered in coconut milk with peppers.", single: 19, trays: [45, 65, 75, 100, 280] },
      { name: "Ofada Rice", description: "Local Ofada rice, best paired with Ofada sauce.", trays: [30, 40, 50] },
      { name: "White Rice", description: "Plain boiled white rice.", trays: [20, 30, 40] },
      { name: "White Rice and Stew", description: "Fluffy white rice served with our tomato stew.", single: 20 },
      { name: "White Rice and Banga (Ofe Akwu)", description: "White rice with palm-fruit banga sauce.", single: 22 },
      { name: "White Rice and Beans", description: "White rice and stewed beans.", single: 22 },
      { name: "Fried Yam with Ugba Sauce", description: "Golden fried yam with spicy ugba (oil bean) sauce.", single: 20 },
      { name: "Fried Plantain and Ugba Sauce", description: "Sweet fried plantain (dodo) with ugba sauce.", single: 20 },
      { name: "Stir-fry Spaghetti", description: "Spaghetti stir-fried with vegetables and protein.", single: 20 },
      { name: "Jollof Spaghetti", description: "Spaghetti cooked jollof-style in a peppery tomato sauce.", single: 18, trays: [35, 60, 95, 115, 215] },
      { name: "Asun Rice", description: "Rice served with spicy smoked goat meat.", trays: [45, 65, 75, 100, 280] },
      { name: "Seafood Fried Rice", description: "Fried rice prepared with seafood.", trays: [45, 65, 95, 145, 245] },
      { name: "Banga Rice", description: "Rice served with rich palm-fruit sauce.", trays: [50, 95, 140, 200, 450] },
      { name: "Native Spaghetti", description: "Spaghetti cooked with palm oil and seafood flavours.", trays: [50, 100, 140, 240, 450] },
      { name: "Special Fried Rice", description: "Premium fried rice with a selection of proteins.", trays: [60, 120, 150, 240, 295] },
    ],
  },
  {
    name: "Soups & Stews",
    slug: "soups-and-stews",
    description: "All soups come with assorted meat (beef, pomo, etc.).",
    dishes: [
      { name: "Egusi Soup", description: "Melon seed soup with leafy greens and assorted meat.", single: 20, trays: [22, 60, 120, 175, 245], featured: true },
      { name: "Oha Soup", description: "Traditional Igbo soup with tender oha leaves.", single: 20, trays: [22, 55, 120, 180, 250] },
      { name: "Ogbono Soup", description: "Draw soup made with ground ogbono seeds.", single: 20, trays: [22, 55, 120, 180, 250] },
      { name: "Bitter Leaf Soup", description: "Ofe Onugbu, washed bitter leaf in a cocoyam-thickened soup.", single: 23, trays: [22, 55, 120, 180, 245] },
      { name: "Ofe Nsala (White Soup)", description: "Light, peppery white soup thickened with yam.", single: 20, trays: [22, 55, 120, 180, 250] },
      { name: "Efo Riro", description: "Yoruba spinach stew with peppers and assorted meat.", single: 20, trays: [24, 60, 120, 175, 245] },
      { name: "Etoroto", description: "Traditional peppered cow skin and vegetable delicacy.", single: 20 },
      { name: "Afang Soup", description: "Efik soup of afang and waterleaf.", single: 20, trays: [22, 55, 120, 145, 240] },
      { name: "Edikaikong", description: "Rich vegetable soup of ugu and waterleaf.", single: 35, trays: [24, 60, 120, 175, 245] },
      { name: "Okro Soup", description: "Fresh okra soup with assorted meat and fish.", single: 25, trays: [22, 55, 120, 175, 245] },
      { name: "Ofe Owerri", description: "Premium Owerri soup with okazi and uziza leaves.", single: 30 },
      { name: "Fisherman Soup", description: "Seafood soup loaded with fresh fish and shellfish.", single: 35, trays: [25, 65, 140, 190, 350] },
      { name: "Banga Soup", description: "Palm-fruit soup prepared with seafood and spices.", trays: [20, 60, 110, 190, 350] },
      { name: "Ofada Sauce", description: "Spicy green-pepper sauce (ayamase) with assorted meat.", trays: [55, 90, 100] },
      { name: "Beef Stew", description: "Classic Nigerian tomato stew with beef.", single: 25, trays: [60, 115, 165, 295] },
      { name: "Turkey Stew", description: "Tomato and pepper stew with turkey.", single: 20, trays: [55, 115, 165, 345] },
      { name: "Chicken Stew", description: "Tomato and pepper stew with chicken.", single: 25, trays: [60, 120, 165, 295] },
      { name: "Agama Soup", description: "Traditional pepper soup-style broth.", single: 25 },
      { name: "Catfish Stew", description: "Tomato and pepper stew with catfish.", single: 25 },
      { name: "Pepper Soup", description: "Spicy, aromatic pepper soup. Tell us your choice of meat or fish in the order notes.", trays: [55, 95, 145, 225, 495] },
      { name: "Catfish Pepper Soup", description: "Fresh catfish in spicy pepper soup broth.", single: 20 },
      { name: "Goat Meat Pepper Soup", description: "Tender goat meat in pepper soup spices.", single: 20 },
      { name: "Assorted Meat Pepper Soup", description: "Assorted meats in a hot pepper soup broth.", single: 20 },
      { name: "Seafood Okra", description: "Okra soup prepared with seafood.", single: 28, trays: [25, 65, 140, 190, 350] },
    ],
  },
  {
    name: "Proteins",
    slug: "proteins",
    description: "Peppered meats, fried and tossed in our signature pepper sauce.",
    dishes: [
      { name: "Peppered Beef", description: "Tender beef in spicy pepper sauce.", single: 30, trays: [25, 70, 135, 185, 375, 745] },
      { name: "Peppered Assorted Meats", description: "Beef, tripe, pomo and more in pepper sauce.", single: 32, trays: [25, 65, 135, 150, 375, 680] },
      { name: "Peppered Chicken", description: "Fried chicken tossed in pepper sauce.", single: 27, trays: [25, 60, 110, 150, 345, 645], featured: true },
      { name: "Peppered Turkey", description: "Fried turkey tossed in pepper sauce.", single: 25, trays: [25, 60, 130, 175, 345, 645], featured: true },
      { name: "Peppered Gizzards", description: "Chicken gizzards in spicy pepper sauce.", single: 22, trays: [30, 75, 135, 205, 415, 795] },
      { name: "Peppered Snails", description: "Giant snails in a rich pepper sauce.", single: 75, trays: [30, 75, 135, 205, 415, 795] },
      { name: "GizDodo", description: "Gizzards and fried plantain in pepper sauce.", trays: [55, 115, 175, 225] },
      { name: "Asun", description: "Spicy smoked goat meat.", trays: [40, 90, 175, 245, 470, 840] },
      { name: "Beef Suya", description: "Spicy grilled beef skewers with yaji spice and onions.", single: 15, trays: [40, 75, 135, 185] },
      { name: "Mixed Protein", description: "A selection of assorted protein.", trays: [25, 65, 135, 150, 375, 680] },
      { name: "Goatmeat", description: "Peppered goat meat.", trays: [25, 65, 175, 245, 470, 685] },
      { name: "Spiced Pomo", description: "Smoked and spiced cow skin.", trays: [30, 75, 135, 205, 415, 795] },
    ],
  },
  {
    name: "Small Chops & Specials",
    slug: "small-chops-and-specials",
    description: "Street-food favourites and party bites.",
    dishes: [
      { name: "Bole", description: "Roasted plantain served with spicy fish and pepper sauce.", single: 20, featured: true },
      { name: "Suya", description: "Spicy grilled beef skewers with yaji spice and onions.", single: 15, featured: true },
      { name: "Abacha", description: "African salad of shredded cassava with ugba and garden eggs.", single: 19 },
      { name: "Nkwobi", description: "Cow foot in a spicy palm-oil utazi sauce.", single: 18, trays: [70, 130, 185, 345] },
      { name: "Shawarma", description: "Chicken or beef shawarma wrap.", single: 8 },
      { name: "Meat Pie", description: "Flaky pastry filled with minced meat, potato and carrot.", single: 3 },
      { name: "Moi Moi", description: "Steamed bean pudding with peppers and seasoning.", single: 3 },
    ],
  },
  {
    name: "Porridge",
    slug: "porridge",
    description: "Comforting one-pot porridges.",
    dishes: [
      { name: "Yam Porridge", description: "Asaro, yam cooked in a peppery palm-oil sauce.", single: 20, trays: [55, 75, 100] },
      { name: "Beans Porridge", description: "Soft beans cooked with palm oil and peppers.", single: 15, trays: [55, 75, 100] },
      { name: "Beans & Corn Porridge", description: "Beans and sweetcorn porridge (adalu).", single: 25, trays: [60, 85, 120] },
      { name: "Plantain Porridge", description: "Ripe or unripe plantain porridge with greens.", single: 22 },
    ],
  },
];

/** Extras listed on the flyer "at an additional cost". No price was given, so they start unpriced. */
export const SEED_EXTRAS = ["Pomo", "Smoked Fish", "Dried Fish", "Smoked Turkey", "Smoked Chicken"];

export const TRAY_LABELS = ["1L tray", "2L tray", "4L tray", "6L tray", "12L tray", "24L tray"] as const;
export const SINGLE_LABEL = "Single portion";
