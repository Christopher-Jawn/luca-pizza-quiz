export interface Ingredient {
  name: string
  imageUrl: string
}

export interface Pizza {
  id: string
  name: string
  price: number
  type: 'bianco' | 'rosso'
  ingredients: Ingredient[]
}

function ing(name: string): Ingredient {
  return { name, imageUrl: '' }
}

export const PIZZAS: Pizza[] = [
  {
    id: 'margherita',
    name: 'Margherita',
    price: 17,
    type: 'rosso',
    ingredients: [
      ing('Organic Tomato Sauce'),
      ing('Fior Di Latte Mozzarella'),
      ing('Garlic'),
      ing('Basil'),
    ],
  },
  {
    id: 'pizza-gina',
    name: 'Pizza Gina',
    price: 18,
    type: 'bianco',
    ingredients: [
      ing('Taleggio Crema'),
      ing('Garlic'),
      ing('Mozzarella'),
      ing('Fontina'),
      ing('Wild Oregano'),
      ing('Sicilian Extra Virgin Olive Oil'),
    ],
  },
  {
    id: 'classico',
    name: 'Classico',
    price: 16,
    type: 'rosso',
    ingredients: [
      ing('Organic Tomato Sauce'),
      ing('Mozzarella'),
      ing('Parmigiano Reggiano'),
    ],
  },
  {
    id: 'norcia',
    name: 'Norcia',
    price: 22,
    type: 'bianco',
    ingredients: [
      ing('Taleggio Crema'),
      ing('Thyme'),
      ing('Mozzarella'),
      ing('Grana Padana'),
      ing('Pancetta'),
      ing('Black Truffle'),
    ],
  },
  {
    id: 'pepperoni',
    name: 'Pepperoni',
    price: 18,
    type: 'rosso',
    ingredients: [
      ing('Organic Tomato Sauce'),
      ing('Garlic'),
      ing('Mozzarella'),
      ing('Ezzo Pepperoni'),
    ],
  },
  {
    id: 'sandro',
    name: 'Sandro',
    price: 20,
    type: 'bianco',
    ingredients: [
      ing('Crema'),
      ing('Garlic'),
      ing('Pork Sausage'),
      ing('Mozzarella'),
      ing('Gouda'),
      ing('Basil Pistachio Pesto'),
    ],
  },
  {
    id: 'salsiccia',
    name: 'Salsiccia',
    price: 21,
    type: 'rosso',
    ingredients: [
      ing('Savory Organic Tomato Sauce'),
      ing('Wild Oregano'),
      ing('Housemade Sausage'),
      ing('Red Onion'),
      ing('Pecorino'),
      ing('Mozzarella'),
      ing('Dried Chili Flakes'),
    ],
  },
  {
    id: 'diavola',
    name: 'Diavola',
    price: 19,
    type: 'rosso',
    ingredients: [
      ing('Spicy Organic Tomato Sauce'),
      ing('Garlic'),
      ing('Smoked Mozzarella'),
      ing('Oregano'),
      ing('Pickled Chilies'),
    ],
  },
  {
    id: 'bianco-rosso',
    name: 'Bianco Rosso',
    price: 17,
    type: 'bianco',
    ingredients: [
      ing('Crema'),
      ing('Mozzarella'),
      ing('Savory Tomato Sauce'),
      ing('Garlic'),
      ing('Pecorino'),
      ing('Grana Padana'),
    ],
  },
  {
    id: 'doppio',
    name: 'Doppio',
    price: 22,
    type: 'rosso',
    ingredients: [
      ing('Organic Tomato Sauce'),
      ing('Cherry Tomatoes'),
      ing('Garlic'),
      ing('Double Basil'),
      ing('Fior Di Latte Mozzarella'),
      ing('Burrata'),
    ],
  },
  {
    id: 'funghi',
    name: 'Funghi',
    price: 21,
    type: 'bianco',
    ingredients: [
      ing('Taleggio Crema'),
      ing('Roasted Mixed Mushrooms'),
      ing('Garlic'),
      ing('Thyme'),
      ing('Mozzarella'),
      ing('Fontina'),
      ing('Chives'),
      ing('Pickled Mustard Seeds'),
    ],
  },
  {
    id: 'piccante',
    name: 'Piccante',
    price: 22,
    type: 'rosso',
    ingredients: [
      ing('Savory Tomato Sauce'),
      ing('Garlic'),
      ing('Mozzarella'),
      ing('Pecorino'),
      ing('Spicy Soppressata'),
      ing('Aleppo Chili'),
      ing('Hot Honey'),
    ],
  },
  {
    id: 'sorrento',
    name: 'Sorrento',
    price: 19,
    type: 'bianco',
    ingredients: [
      ing('Taleggio Crema'),
      ing('Fior Di Latte Mozzarella'),
      ing('Shaved Whole Lemon'),
      ing('Garlic'),
      ing('Fresh Basil'),
      ing('Parmigiano'),
    ],
  },
  {
    id: 'cannavaro',
    name: 'Cannavaro',
    price: 20,
    type: 'bianco',
    ingredients: [
      ing('Crema'),
      ing('Parmigiano'),
      ing('Garlic'),
      ing('Mozzarella'),
      ing('Smoked Mozzarella'),
      ing('Housemade Sausage'),
      ing('Marinated Shallots'),
      ing('Calabrian Chili'),
    ],
  },
  {
    id: 'scampi',
    name: 'Scampi',
    price: 23,
    type: 'bianco',
    ingredients: [
      ing('Crema'),
      ing('Shaved Garlic'),
      ing('Rock Shrimp'),
      ing('Caputo Mozzarella'),
      ing('Spring Onion'),
      ing('Lemon Zest'),
      ing('Parsley'),
    ],
  },
]
