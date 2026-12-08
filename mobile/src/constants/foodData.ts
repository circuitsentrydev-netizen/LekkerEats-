export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  popular?: boolean;
}

const foodData: FoodItem[] = [
  {
    id: "1",
    name: "Classic Beef Burger",
    description:
      "Juicy grilled beef patty, cheddar cheese, fresh lettuce, tomato, and our signature sauce.",
    price: 89.99,
    category: "Burgers",
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd",
    popular: true,
  },
  {
    id: "2",
    name: "Crispy Chicken Burger",
    description:
      "Crispy golden chicken fillet with creamy mayo, lettuce, and a soft toasted bun.",
    price: 79.99,
    category: "Burgers",
    image:
      "https://images.unsplash.com/photo-1606755962773-d324e0a13086",
    popular: true,
  },
  {
    id: "3",
    name: "Loaded Cheese Fries",
    description:
      "Golden crispy fries topped with melted cheese and our delicious special sauce.",
    price: 49.99,
    category: "Sides",
    image:
      "https://images.unsplash.com/photo-1573080496219-bb080dd4f877",
  },
  {
    id: "4",
    name: "Grilled Chicken Meal",
    description:
      "Flame-grilled chicken served with seasoned rice and a fresh side salad.",
    price: 119.99,
    category: "Mains",
    image:
      "https://images.unsplash.com/photo-1532550907401-a500c9a57435",
    popular: true,
  },
  {
    id: "5",
    name: "Chocolate Lava Cake",
    description:
      "Rich chocolate cake with a warm gooey chocolate centre.",
    price: 54.99,
    category: "Desserts",
    image:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c",
  },
  {
    id: "6",
    name: "Strawberry Milkshake",
    description:
      "Creamy strawberry milkshake blended with vanilla ice cream.",
    price: 39.99,
    category: "Beverages",
    image:
      "https://images.unsplash.com/photo-1572490122747-3968b75cc699",
  },
  {
    id: "7",
    name: "BBQ Beef Ribs",
    description:
      "Tender BBQ glazed beef ribs served with golden chips.",
    price: 159.99,
    category: "Mains",
    image:
      "https://images.unsplash.com/photo-1544025162-d76694265947",
    popular: true,
  },
  {
    id: "8",
    name: "Fresh Lemonade",
    description:
      "Refreshing homemade lemonade with fresh lemon and a hint of mint.",
    price: 29.99,
    category: "Beverages",
    image:
      "https://images.unsplash.com/photo-1513558161293-cdaf765edfd7",
  },
];

export default foodData;