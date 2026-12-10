
import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import sql from "../config/db";
import { authenticateToken, AuthenticatedRequest } from "../middleware/authMiddleware";

const router = Router();

const registerSchema = z.object({
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(8).max(72),
  address: z.string().trim().max(500).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

function createToken(userId: string, role: string): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing from the .env file");
  }

  return jwt.sign(
    { userId, role },
    secret,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req: Request, res: Response) => {
  try {
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details",
        errors: validation.error.issues.map((issue) => issue.message),
      });
    }

    const {
      firstName,
      lastName,
      email,
      phone,
      password,
      address,
    } = validation.data;

    const normalizedEmail = email.toLowerCase();

    const existingUser = await sql`
      SELECT id FROM users
      WHERE email = ${normalizedEmail}
      LIMIT 1
    `;

    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const insertedUsers = await sql`
      INSERT INTO users (
        first_name,
        last_name,
        email,
        phone,
        password_hash,
        role,
        address
      )
      VALUES (
        ${firstName},
        ${lastName},
        ${normalizedEmail},
        ${phone || null},
        ${passwordHash},
        'customer',
        ${address || null}
      )
      RETURNING id, first_name, last_name, email, phone, role, address
    `;

    const user = insertedUsers[0];
    const token = createToken(user.id, user.role);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user,
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create account",
    });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details",
      });
    }

    const email = validation.data.email.toLowerCase();
    const { password } = validation.data;

    const users = await sql`
      SELECT
        id,
        first_name,
        last_name,
        email,
        phone,
        password_hash,
        role,
        address
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = users[0];
    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = createToken(user.id, user.role);

    const {
      password_hash: _passwordHash,
      ...safeUser
    } = user;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: safeUser,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
});


const profileSchema = z.object({
  firstName: z.string().trim().min(2).max(50).optional(),
  lastName: z.string().trim().min(2).max(50).optional(),
  email: z.string().trim().email().max(255).optional(),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(500).optional(),
});

router.get(
  "/profile",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const users = await sql`
        SELECT id, first_name, last_name, email, phone, role, address
        FROM users
        WHERE id = ${req.user.userId}
        LIMIT 1
      `;

      if (users.length === 0) {
        return res.status(404).json({ success: false, message: "User profile not found" });
      }

      return res.status(200).json({
        success: true,
        message: "Profile retrieved successfully",
        user: users[0],
      });
    } catch (error) {
      console.error("Get profile error:", error);
      return res.status(500).json({ success: false, message: "Unable to retrieve profile" });
    }
  }
);

router.patch(
  "/profile",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Authentication required" });
      }

      const validation = profileSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid profile details",
          errors: validation.error.issues.map((issue) => issue.message),
        });
      }

      const currentUsers = await sql`
        SELECT id, first_name, last_name, email, phone, role, address
        FROM users
        WHERE id = ${req.user.userId}
        LIMIT 1
      `;

      if (currentUsers.length === 0) {
        return res.status(404).json({ success: false, message: "User profile not found" });
      }

      const current = currentUsers[0];
      const values = validation.data;
      const firstName = values.firstName ?? current.first_name;
      const lastName = values.lastName ?? current.last_name;
      const email = (values.email ?? current.email).toLowerCase();
      const phone = values.phone ?? current.phone ?? "";
      const address = values.address ?? current.address ?? "";

      if (email !== current.email) {
        const duplicates = await sql`
          SELECT id FROM users
          WHERE email = ${email} AND id <> ${req.user.userId}
          LIMIT 1
        `;

        if (duplicates.length > 0) {
          return res.status(409).json({
            success: false,
            message: "An account with this email already exists",
          });
        }
      }

      const updatedUsers = await sql`
        UPDATE users
        SET first_name = ${firstName},
            last_name = ${lastName},
            email = ${email},
            phone = ${phone || null},
            address = ${address || null}
        WHERE id = ${req.user.userId}
        RETURNING id, first_name, last_name, email, phone, role, address
      `;

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user: updatedUsers[0],
      });
    } catch (error) {
      console.error("Update profile error:", error);
      return res.status(500).json({ success: false, message: "Unable to update profile" });
    }
  }
);

export default router;

const expoPushTokenSchema = z.object({
  token: z.string().trim().regex(/^(Expo|Exponent)PushToken\[[^\]]+\]$/, "Invalid Expo push token"),
});

router.post(
  "/push-token",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    const validation = expoPushTokenSchema.safeParse(req.body);
    if (!validation.success || !req.user?.userId) {
      return res.status(400).json({ success: false, message: "A valid push token is required" });
    }

    try {
      await sql`
        UPDATE users
        SET expo_push_token = ${validation.data.token}
        WHERE id = ${req.user.userId}
      `;
      return res.status(200).json({ success: true, message: "Push token registered" });
    } catch (error) {
      console.error("Register push token error:", error);
      return res.status(500).json({ success: false, message: "Unable to register push token" });
    }
  }
);


router.delete(
  "/push-token",
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user?.userId) {
      return res.status(401).json({ success: false, message: "Authentication required" });
    }

    try {
      await sql`
        UPDATE users
        SET expo_push_token = NULL
        WHERE id = ${req.user.userId}
      `;
      return res.status(200).json({ success: true, message: "Push token removed" });
    } catch (error) {
      console.error("Remove push token error:", error);
      return res.status(500).json({ success: false, message: "Unable to remove push token" });
    }
  }
);
