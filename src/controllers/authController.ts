import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db";
import { getJwtSecret, verifyToken } from "../middleware/authMiddleware";
import { parseNewUser } from "../validation/userInput";

// Compared against when the email does not exist, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

// Open only while there are no users (first account of a new installation).
// After that, only someone already logged in can register another user.
const register = async (req: Request, res: Response) => {
  const input = parseNewUser(req.body);
  if (!input.ok) {
    return res.status(400).json({ message: input.message });
  }

  try {
    if (!verifyToken(req)) {
      const { rows } = await pool.query(
        "SELECT EXISTS (SELECT 1 FROM users) AS has_users"
      );
      if (rows[0].has_users) {
        return res.status(401).json({ message: "Authentication required" });
      }
    }

    const { name, email, password } = input.value;
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, hashedPassword]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const login = async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const result = await pool.query(
      "SELECT id, email, password FROM users WHERE email = $1",
      [email]
    );
    const user = result.rows[0];
    const matches = await bcrypt.compare(
      password,
      user?.password ?? DUMMY_HASH
    );

    if (user && matches) {
      const token = jwt.sign(
        { id: user.id, email: user.email },
        getJwtSecret(),
        { algorithm: "HS256", expiresIn: "8h" }
      );
      res.json({ token });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export { register, login };
