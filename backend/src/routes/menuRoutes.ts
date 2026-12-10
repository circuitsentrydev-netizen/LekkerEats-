
import { Router, Request, Response } from "express";
import sql from "../config/db";

const router = Router();

router.get("/categories", async (_req: Request, res: Response) => {
  try {
    const categories = await sql`
      SELECT id, name, description, image_url, is_active
      FROM food_categories
      WHERE is_active = true
      ORDER BY name ASC
    `;

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error("Failed to fetch food categories:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch food categories",
    });
  }
});

router.get("/items", async (req: Request, res: Response) => {
  try {
    const categoryId =
      typeof req.query.categoryId === "string"
        ? req.query.categoryId
        : null;

    const popular =
      typeof req.query.popular === "string"
        ? req.query.popular === "true"
        : null;

    let items;

    if (categoryId && popular === true) {
      items = await sql`
        SELECT
          id,
          category_id,
          name,
          description,
          price,
          image_url,
          is_available,
          is_popular,
          extra_options,
          removable_ingredients
        FROM food_items
        WHERE category_id = ${categoryId}
          AND is_available = true
          AND is_popular = true
        ORDER BY name ASC
      `;
    } else if (categoryId) {
      items = await sql`
        SELECT
          id,
          category_id,
          name,
          description,
          price,
          image_url,
          is_available,
          is_popular,
          extra_options,
          removable_ingredients
        FROM food_items
        WHERE category_id = ${categoryId}
          AND is_available = true
        ORDER BY name ASC
      `;
    } else if (popular === true) {
      items = await sql`
        SELECT
          id,
          category_id,
          name,
          description,
          price,
          image_url,
          is_available,
          is_popular,
          extra_options,
          removable_ingredients
        FROM food_items
        WHERE is_available = true
          AND is_popular = true
        ORDER BY name ASC
      `;
    } else {
      items = await sql`
        SELECT
          id,
          category_id,
          name,
          description,
          price,
          image_url,
          is_available,
          is_popular,
          extra_options,
          removable_ingredients
        FROM food_items
        WHERE is_available = true
        ORDER BY name ASC
      `;
    }

    res.status(200).json({
      success: true,
      data: items,
    });
  } catch (error) {
    console.error("Failed to fetch menu items:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch menu items",
    });
  }
});

export default router;
